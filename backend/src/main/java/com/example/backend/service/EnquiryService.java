package com.example.backend.service;

import com.example.backend.config.TimeSlotCatalog;
import com.example.backend.model.Enquiry;
import com.example.backend.model.Notification;
import com.example.backend.repository.EnquiryRepository;
import com.example.backend.repository.NotificationRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

import static com.example.backend.model.EnquiryFields.BATCH;
import static com.example.backend.model.EnquiryFields.CREATED_AT;
import static com.example.backend.model.EnquiryFields.EMAIL;
import static com.example.backend.model.EnquiryFields.FOLLOWUP_DATE;
import static com.example.backend.model.EnquiryFields.FOLLOWUP_SLOT;
import static com.example.backend.model.EnquiryFields.FOLLOWUP_START_AT;
import static com.example.backend.model.EnquiryFields.MOBILE;
import static com.example.backend.model.EnquiryFields.NAME;
import static com.example.backend.model.EnquiryFields.STAGE;
import static com.example.backend.model.EnquiryFields.STATUS;

@Service
@Slf4j
public class EnquiryService {

    private static final Pattern NAME_PATTERN = Pattern.compile("^[A-Za-z.\\s]{2,60}$");
    private static final Pattern MOBILE_PATTERN = Pattern.compile("^[6-9]\\d{9}$");
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$");
    private static final Set<String> VALID_STATUSES = Set.of("new", "interested", "moderately_interested",
            "not_interested");
    private static final int MAX_SUBMISSIONS_PER_IP_PER_HOUR = 5;

    private final EnquiryRepository enquiryRepository;
    private final NotificationRepository notificationRepository;
    private final TimeSlotCatalog timeSlotCatalog;
    private final WhatsAppService whatsAppService;
    private final AdminAlertStreamService alertStreamService;
    private final MongoTemplate mongoTemplate;

    private final Map<String, Deque<Instant>> ipRateBuckets = new ConcurrentHashMap<>();

    @Value("${FOLLOWUP_TEST_OFFSET_MIN:0}")
    private int testOffsetMin;

    public EnquiryService(
            EnquiryRepository enquiryRepository,
            NotificationRepository notificationRepository,
            TimeSlotCatalog timeSlotCatalog,
            WhatsAppService whatsAppService,
            AdminAlertStreamService alertStreamService,
            MongoTemplate mongoTemplate) {
        this.enquiryRepository = enquiryRepository;
        this.notificationRepository = notificationRepository;
        this.timeSlotCatalog = timeSlotCatalog;
        this.whatsAppService = whatsAppService;
        this.alertStreamService = alertStreamService;
        this.mongoTemplate = mongoTemplate;
    }

    public Enquiry submitPublicEnquiry(
            String rawName,
            String rawMobile,
            String rawEmail,
            String rawBatch,
            String honeypot,
            String clientIp) {
        // Honeypot check: silently succeed without saving/alerting
        if (honeypot != null && !honeypot.isBlank()) {
            log.info("Ignored honeypot enquiry submission from ip={}", clientIp);
            return null;
        }

        enforceIpRateLimit(clientIp);

        String name = sanitizeText(rawName);
        String mobile = normalizeMobile(rawMobile);
        String email = rawEmail == null ? "" : rawEmail.trim().toLowerCase();
        String batch = rawBatch == null ? "" : rawBatch.trim().toLowerCase();

        if (!NAME_PATTERN.matcher(name).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Full Name must be 2–60 characters using letters, spaces, and dots only.");
        }
        if (!MOBILE_PATTERN.matcher(mobile).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Mobile Number must be a valid 10-digit Indian number starting with 6–9.");
        }
        if (!EMAIL_PATTERN.matcher(email).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please provide a valid email address.");
        }
        if (!"online".equals(batch) && !"offline".equals(batch)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Batch must be Online or Offline.");
        }

        Instant now = Instant.now();
        Instant cutoff = now.minus(24, ChronoUnit.HOURS);

        Optional<Enquiry> recentDup = enquiryRepository
                .findFirstByMobileAndLastSubmittedAtAfterOrderByLastSubmittedAtDesc(mobile, cutoff);

        Enquiry saved;
        boolean isDuplicate = recentDup.isPresent();
        if (isDuplicate) {
            Enquiry existing = recentDup.get();
            existing.setLastSubmittedAt(now);
            existing.setSubmissionCount(existing.getSubmissionCount() + 1);
            saved = enquiryRepository.save(existing);
        } else {
            Enquiry enquiry = new Enquiry();
            enquiry.setName(name);
            enquiry.setMobile(mobile);
            enquiry.setEmail(email);
            enquiry.setBatch(batch);
            enquiry.setStatus("new");
            enquiry.setStage("open");
            enquiry.setSubmissionCount(1);
            enquiry.setLastSubmittedAt(now);
            enquiry.setSource("website");

            Enquiry.WhatsappAlertInfo alertInfo = new Enquiry.WhatsappAlertInfo();
            alertInfo.setStatus("pending");
            alertInfo.setAttempts(0);
            enquiry.setWhatsappAlert(alertInfo);

            saved = enquiryRepository.save(enquiry);
        }

        final Enquiry target = saved;
        // Dispatch WhatsApp + Dashboard Notification/SSE in parallel & non-blocking
        CompletableFuture<Void> waFuture = CompletableFuture.runAsync(() -> dispatchNewEnquiryWhatsApp(target));
        CompletableFuture<Void> notifFuture = CompletableFuture
                .runAsync(() -> dispatchNewEnquiryDashboardAlert(target, isDuplicate));
        CompletableFuture.allOf(waFuture, notifFuture).exceptionally(ex -> {
            log.warn("Async enquiry alert dispatch warning: {}", ex.getMessage());
            return null;
        });

        return saved;
    }

    private void dispatchNewEnquiryWhatsApp(Enquiry enquiry) {
        try {
            WhatsAppService.SendResult result = whatsAppService.sendNewEnquiryAlert(enquiry);
            Enquiry latest = enquiryRepository.findById(enquiry.getId()).orElse(enquiry);
            Enquiry.WhatsappAlertInfo info = latest.getWhatsappAlert();
            if (info == null) {
                info = new Enquiry.WhatsappAlertInfo();
            }
            int attempts = info.getAttempts() + 1;
            info.setAttempts(attempts);
            info.setLastAttemptAt(Instant.now());
            if (result.sent()) {
                info.setStatus("sent");
                info.setMessageId(result.messageId());
                info.setError(null);
                info.setNextRetryAt(null);
            } else {
                info.setStatus("failed");
                info.setError(result.error());
                info.setNextRetryAt(computeNextRetryAt(attempts));
            }
            latest.setWhatsappAlert(info);
            enquiryRepository.save(latest);
        } catch (Exception e) {
            log.warn("WhatsApp new enquiry dispatch error id={}: {}", enquiry.getId(), e.getMessage());
        }
    }

    private void dispatchNewEnquiryDashboardAlert(Enquiry enquiry, boolean isDuplicate) {
        try {
            String msg = isDuplicate
                    ? String.format("Repeat enquiry from %s (+91 %s) — %s batch (#%d)",
                            enquiry.getName(), enquiry.getMobile(), capitalize(enquiry.getBatch()),
                            enquiry.getSubmissionCount())
                    : String.format("New enquiry from %s (+91 %s) — %s batch",
                            enquiry.getName(), enquiry.getMobile(), capitalize(enquiry.getBatch()));
            Notification notif = notificationRepository.save(new Notification("NEW_ENQUIRY", enquiry.getId(), msg));
            alertStreamService.emitToAdmins("enquiry:new", Map.of(
                    "notification", notif,
                    "enquiry", enquiry));
        } catch (Exception e) {
            log.warn("Dashboard notification error id={}: {}", enquiry.getId(), e.getMessage());
        }
    }

    public static Instant computeNextRetryAt(int attempts) {
        long minutes = switch (attempts) {
            case 1 -> 1;
            case 2 -> 5;
            case 3 -> 15;
            default -> 0;
        };
        return minutes > 0 ? Instant.now().plus(minutes, ChronoUnit.MINUTES) : null;
    }

    private void enforceIpRateLimit(String clientIp) {
        String key = (clientIp == null || clientIp.isBlank()) ? "unknown" : clientIp.trim();
        Instant now = Instant.now();
        Instant windowStart = now.minus(1, ChronoUnit.HOURS);
        Deque<Instant> bucket = ipRateBuckets.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (bucket) {
            while (!bucket.isEmpty() && bucket.peekFirst().isBefore(windowStart)) {
                bucket.pollFirst();
            }
            if (bucket.size() >= MAX_SUBMISSIONS_PER_IP_PER_HOUR) {
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                        "Too many enquiry submissions from this network. Please try again in an hour.");
            }
            bucket.addLast(now);
        }
    }

    public Enquiry updateStatus(String id, String newStatus, String adminEmail) {
        if (newStatus == null || !VALID_STATUSES.contains(newStatus.trim())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid interest status.");
        }
        String targetStatus = newStatus.trim();
        Enquiry enquiry = enquiryRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Enquiry not found."));

        // State machine enforcement
        if ("scheduled".equals(enquiry.getStage())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Interest dropdown is locked while a follow-up is scheduled. Cancel or wait until the slot time arrives.");
        }
        if ("closed".equals(enquiry.getStage())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This enquiry is closed. Click Reopen before changing status.");
        }

        String oldStatus = enquiry.getStatus();
        Instant now = Instant.now();

        enquiry.setStatus(targetStatus);
        if ("interested".equals(targetStatus) || "not_interested".equals(targetStatus)) {
            enquiry.setStage("closed");
        } else {
            enquiry.setStage("open");
        }

        enquiry.getStatusHistory().add(new Enquiry.StatusHistoryEntry(oldStatus, targetStatus, adminEmail, now));
        return enquiryRepository.save(enquiry);
    }

    public Enquiry scheduleFollowUp(String id, String dateStr, String slotKey, String adminEmail) {
        if (dateStr == null || dateStr.isBlank() || slotKey == null || slotKey.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Follow-up date and time slot are both required.");
        }
        Enquiry enquiry = enquiryRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Enquiry not found."));

        if ("closed".equals(enquiry.getStage())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This enquiry is closed. Reopen it before scheduling a follow-up.");
        }

        if (timeSlotCatalog.findByKey(slotKey).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid follow-up time slot.");
        }

        Instant startAt;
        try {
            startAt = timeSlotCatalog.computeStartAtUtc(dateStr, slotKey, testOffsetMin > 0 ? testOffsetMin : null);
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid follow-up date or slot.");
        }

        Instant now = Instant.now();
        if (!startAt.isAfter(now)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Follow-up date and slot must be in the future.");
        }

        boolean isReschedule = "scheduled".equals(enquiry.getStage()) && enquiry.getFollowUp() != null;
        String action = isReschedule ? "rescheduled" : "scheduled";

        Enquiry.FollowUpInfo info = new Enquiry.FollowUpInfo();
        info.setDate(dateStr.trim());
        info.setSlot(slotKey.trim());
        info.setStartAt(startAt);
        info.setReminderSentAt(null);
        info.setReminderStatus(null);
        info.setReminderMessageId(null);

        enquiry.setFollowUp(info);
        enquiry.setStage("scheduled");
        enquiry.getFollowUpHistory().add(new Enquiry.FollowUpHistoryEntry(
                info.getDate(), info.getSlot(), action, adminEmail, now, enquiry.getStatus()));

        return enquiryRepository.save(enquiry);
    }

    public Enquiry cancelFollowUp(String id, String adminEmail) {
        Enquiry enquiry = enquiryRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Enquiry not found."));

        if (!"scheduled".equals(enquiry.getStage()) && !"due".equals(enquiry.getStage())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Only scheduled or due follow-ups can be cancelled.");
        }

        Enquiry.FollowUpInfo prev = enquiry.getFollowUp();
        enquiry.getFollowUpHistory().add(new Enquiry.FollowUpHistoryEntry(
                prev != null ? prev.getDate() : null,
                prev != null ? prev.getSlot() : null,
                "cancelled",
                adminEmail,
                Instant.now(),
                enquiry.getStatus()));

        enquiry.setFollowUp(null);
        enquiry.setStage("open");
        return enquiryRepository.save(enquiry);
    }

    public Enquiry reopenEnquiry(String id, String adminEmail) {
        Enquiry enquiry = enquiryRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Enquiry not found."));

        if (!"closed".equals(enquiry.getStage())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only closed enquiries can be reopened.");
        }

        String oldStatus = enquiry.getStatus();
        enquiry.setStage("open");
        enquiry.setStatus("new");
        enquiry.getStatusHistory().add(new Enquiry.StatusHistoryEntry(oldStatus, "new", adminEmail, Instant.now()));
        return enquiryRepository.save(enquiry);
    }

    public Enquiry updateRemarks(String id, String remarks) {
        Enquiry enquiry = enquiryRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Enquiry not found."));
        enquiry.setRemarks(remarks != null ? remarks.trim() : "");
        enquiry.setUpdatedAt(Instant.now());
        return enquiryRepository.save(enquiry);
    }

    public void deleteEnquiry(String id) {
        enquiryRepository.deleteById(id);
        notificationRepository.deleteByEnquiryId(id);
    }

    public void purgeAllEnquiries() {
        enquiryRepository.deleteAll();
        notificationRepository.deleteAll();
    }

    public int purgeDummyEnquiries() {
        List<String> dummyNames = List.of(
                "Ananya Sharma", "Rohit Verma", "Sneha Reddy", "Kiran Kumar",
                "Priya Nair", "Vikram Joshi", "Meera Krishnan", "Arjun Patel",
                "Divya Menon", "Suresh Babu", "Lakshmi Narayana", "Deepak Rao",
                "Pooja Deshmukh", "Nikhil Varma", "Harika Devi");
        List<String> dummyEmails = List.of(
                "ananya.sharma@gmail.com", "rohit.verma@yahoo.com", "sneha.reddy@gmail.com",
                "kiran.k@outlook.com", "priya.nair@gmail.com", "vikram.joshi@gmail.com",
                "meera.k@gmail.com", "arjun.patel@gmail.com", "divya.menon@gmail.com",
                "suresh.babu@gmail.com", "lakshmi.n@gmail.com", "deepak.rao@gmail.com",
                "pooja.d@gmail.com", "nikhil.v@gmail.com", "harika.devi@gmail.com");
        Query query = new Query(new Criteria().orOperator(
                Criteria.where(NAME).in(dummyNames),
                Criteria.where(EMAIL).in(dummyEmails)));
        List<Enquiry> dummies = mongoTemplate.find(query, Enquiry.class);
        if (!dummies.isEmpty()) {
            List<String> ids = new ArrayList<>();
            for (Enquiry d : dummies) {
                if (d != null && d.getId() != null) {
                    ids.add(d.getId());
                }
            }
            mongoTemplate.remove(query, Enquiry.class);
            if (!ids.isEmpty()) {
                notificationRepository.deleteByEnquiryIdIn(ids);
            }
        }
        return dummies.size();
    }

    public Map<String, Object> queryEnquiries(
            List<String> statuses,
            String stage,
            String batch,
            String followUpDatePreset,
            String followUpFrom,
            String followUpTo,
            String followUpSlot,
            String enquiryFrom,
            String enquiryTo,
            String search,
            String sortParam,
            int page,
            int size) {
        Query query = buildFilterQuery(statuses, stage, batch, followUpDatePreset, followUpFrom, followUpTo,
                followUpSlot, enquiryFrom, enquiryTo, search);

        long total = mongoTemplate.count(query, Enquiry.class);

        Sort sort = buildSort(sortParam);

        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));
        query.with(sort).skip((long) safePage * safeSize).limit(safeSize);

        List<Enquiry> items = mongoTemplate.find(query, Enquiry.class);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("items", items);
        result.put("total", total);
        result.put("page", safePage);
        result.put("size", safeSize);
        result.put("totalPages", (int) Math.ceil((double) total / safeSize));
        result.put("counts", getQuickCounts());
        return result;
    }

    public List<Enquiry> exportFiltered(
            List<String> statuses,
            String stage,
            String batch,
            String followUpDatePreset,
            String followUpFrom,
            String followUpTo,
            String followUpSlot,
            String enquiryFrom,
            String enquiryTo,
            String search,
            String sortParam) {
        Query query = buildFilterQuery(statuses, stage, batch, followUpDatePreset, followUpFrom, followUpTo,
                followUpSlot, enquiryFrom, enquiryTo, search);
        Sort sort = buildSort(sortParam);
        query.with(sort);
        return mongoTemplate.find(query, Enquiry.class);
    }

    private Sort buildSort(String sortParam) {
        return switch (sortParam == null ? "newest" : sortParam) {
            case "oldest" -> Sort.by(Sort.Order.asc(CREATED_AT));
            case "upcoming" -> Sort.by(Sort.Order.asc(FOLLOWUP_START_AT), Sort.Order.desc(CREATED_AT));
            default -> Sort.by(Sort.Order.desc(CREATED_AT));
        };
    }

    public Map<String, Long> getQuickCounts() {
        String todayIst = LocalDate.now(TimeSlotCatalog.IST_ZONE).toString();
        Map<String, Long> counts = new LinkedHashMap<>();
        counts.put("all", enquiryRepository.count());
        counts.put("new", mongoTemplate.count(Query.query(Criteria.where(STATUS).is("new")), Enquiry.class));
        counts.put("due", enquiryRepository.countByStage("due"));
        counts.put("scheduledToday", mongoTemplate.count(
                Query.query(Criteria.where(STAGE).is("scheduled").and(FOLLOWUP_DATE).is(todayIst)), Enquiry.class));
        counts.put("interested",
                mongoTemplate.count(Query.query(Criteria.where(STATUS).is("interested")), Enquiry.class));
        counts.put("moderately_interested",
                mongoTemplate.count(Query.query(Criteria.where(STATUS).is("moderately_interested")), Enquiry.class));
        counts.put("not_interested",
                mongoTemplate.count(Query.query(Criteria.where(STATUS).is("not_interested")), Enquiry.class));
        return counts;
    }

    private Query buildFilterQuery(
            List<String> statuses,
            String stage,
            String batch,
            String followUpDatePreset,
            String followUpFrom,
            String followUpTo,
            String followUpSlot,
            String enquiryFrom,
            String enquiryTo,
            String search) {
        List<Criteria> criteriaList = new ArrayList<>();

        if (statuses != null && !statuses.isEmpty()) {
            List<String> clean = statuses.stream().filter(s -> s != null && !s.isBlank()).map(s -> s.trim()).toList();
            if (!clean.isEmpty()) {
                criteriaList.add(Criteria.where(STATUS).in(clean));
            }
        }
        if (stage != null && !stage.isBlank()) {
            criteriaList.add(Criteria.where(STAGE).is(stage.trim()));
        }
        if (batch != null && !batch.isBlank()) {
            criteriaList.add(Criteria.where(BATCH).is(batch.trim().toLowerCase()));
        }
        if (followUpSlot != null && !followUpSlot.isBlank()) {
            criteriaList.add(Criteria.where(FOLLOWUP_SLOT).is(followUpSlot.trim()));
        }

        LocalDate todayIst = LocalDate.now(TimeSlotCatalog.IST_ZONE);
        if (followUpDatePreset != null && !followUpDatePreset.isBlank()) {
            switch (followUpDatePreset.trim().toLowerCase()) {
                case "today" -> criteriaList.add(Criteria.where(FOLLOWUP_DATE).is(todayIst.toString()));
                case "tomorrow" -> criteriaList.add(Criteria.where(FOLLOWUP_DATE).is(todayIst.plusDays(1).toString()));
                case "week" -> criteriaList.add(Criteria.where(FOLLOWUP_DATE)
                        .gte(todayIst.toString())
                        .lte(todayIst.plusDays(6).toString()));
                default -> {
                }
            }
        } else {
            if ((followUpFrom != null && !followUpFrom.isBlank()) || (followUpTo != null && !followUpTo.isBlank())) {
                Criteria c = Criteria.where(FOLLOWUP_DATE);
                if (followUpFrom != null && !followUpFrom.isBlank())
                    c = c.gte(followUpFrom.trim());
                if (followUpTo != null && !followUpTo.isBlank())
                    c = c.lte(followUpTo.trim());
                criteriaList.add(c);
            }
        }

        if ((enquiryFrom != null && !enquiryFrom.isBlank()) || (enquiryTo != null && !enquiryTo.isBlank())) {
            Criteria c = Criteria.where(CREATED_AT);
            if (enquiryFrom != null && !enquiryFrom.isBlank()) {
                Instant fromInst = LocalDate.parse(enquiryFrom.trim()).atStartOfDay(TimeSlotCatalog.IST_ZONE)
                        .toInstant();
                c = c.gte(fromInst);
            }
            if (enquiryTo != null && !enquiryTo.isBlank()) {
                Instant toInst = LocalDate.parse(enquiryTo.trim()).plusDays(1).atStartOfDay(TimeSlotCatalog.IST_ZONE)
                        .toInstant();
                c = c.lt(toInst);
            }
            criteriaList.add(c);
        }

        if (search != null && !search.isBlank()) {
            String escaped = Pattern.quote(search.trim());
            criteriaList.add(new Criteria().orOperator(
                    Criteria.where(NAME).regex(escaped, "i"),
                    Criteria.where(MOBILE).regex(escaped, "i"),
                    Criteria.where(EMAIL).regex(escaped, "i")));
        }

        Query q = new Query();
        if (!criteriaList.isEmpty()) {
            q.addCriteria(new Criteria().andOperator(criteriaList.toArray(new Criteria[0])));
        }
        return q;
    }

    private static String normalizeMobile(String raw) {
        if (raw == null)
            return "";
        String digits = raw.replaceAll("[^0-9]", "");
        if (digits.length() == 12 && digits.startsWith("91")) {
            return digits.substring(2);
        }
        if (digits.length() == 11 && digits.startsWith("0")) {
            return digits.substring(1);
        }
        return digits;
    }

    private static String sanitizeText(String raw) {
        if (raw == null)
            return "";
        return raw.replaceAll("<[^>]*>", "")
                .replaceAll("\\s+", " ")
                .trim();
    }

    private static String capitalize(String s) {
        if (s == null || s.isEmpty())
            return "";
        return Character.toUpperCase(s.charAt(0)) + s.substring(1).toLowerCase();
    }
}
