package com.example.backend.scheduler;

import com.example.backend.config.TimeSlotCatalog;
import com.example.backend.model.Enquiry;
import com.example.backend.model.Notification;
import com.example.backend.repository.EnquiryRepository;
import com.example.backend.repository.NotificationRepository;
import com.example.backend.service.AdminAlertStreamService;
import com.example.backend.service.EnquiryService;
import com.example.backend.service.WhatsAppService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import static com.example.backend.model.EnquiryFields.FOLLOWUP_REMINDER_SENT_AT;
import static com.example.backend.model.EnquiryFields.FOLLOWUP_REMINDER_STATUS;
import static com.example.backend.model.EnquiryFields.FOLLOWUP_START_AT;
import static com.example.backend.model.EnquiryFields.STAGE;
import static com.example.backend.model.EnquiryFields.WA_ATTEMPTS;
import static com.example.backend.model.EnquiryFields.WA_NEXT_RETRY_AT;
import static com.example.backend.model.EnquiryFields.WA_STATUS;

/**
 * Runs every minute in Asia/Kolkata to:
 * 1. Atomically claim and dispatch due follow-up reminders.
 * 2. Retry failed new-enquiry WhatsApp alerts (1m, 5m, 15m backoff; max 3 attempts).
 *
 * Cluster / PM2 safety: If NODE_APP_INSTANCE is set, only instance "0" runs the cron.
 */
@Component
@Slf4j
public class EnquiryScheduler {

    private final MongoTemplate mongoTemplate;
    private final EnquiryRepository enquiryRepository;
    private final NotificationRepository notificationRepository;
    private final WhatsAppService whatsAppService;
    private final AdminAlertStreamService alertStreamService;
    private final TimeSlotCatalog timeSlotCatalog;

    public EnquiryScheduler(
            MongoTemplate mongoTemplate,
            EnquiryRepository enquiryRepository,
            NotificationRepository notificationRepository,
            WhatsAppService whatsAppService,
            AdminAlertStreamService alertStreamService,
            TimeSlotCatalog timeSlotCatalog) {
        this.mongoTemplate = mongoTemplate;
        this.enquiryRepository = enquiryRepository;
        this.notificationRepository = notificationRepository;
        this.whatsAppService = whatsAppService;
        this.alertStreamService = alertStreamService;
        this.timeSlotCatalog = timeSlotCatalog;
    }

    @Scheduled(cron = "0 * * * * *", zone = "Asia/Kolkata")
    public void tick() {
        String instance = System.getenv("NODE_APP_INSTANCE");
        if (instance != null && !instance.isBlank() && !"0".equals(instance.trim())) {
            return;
        }

        processDueFollowUps();
        retryFailedNewEnquiryWhatsApp();
    }

    public void processDueFollowUps() {
        Instant now = Instant.now();
        while (true) {
            Query claimQuery = Query.query(new Criteria().andOperator(
                    Criteria.where(STAGE).is("scheduled"),
                    Criteria.where(FOLLOWUP_START_AT).lte(now),
                    Criteria.where(FOLLOWUP_REMINDER_SENT_AT).is(null)
            ));
            Update claimUpdate = new Update()
                    .set(STAGE, "due")
                    .set(FOLLOWUP_REMINDER_SENT_AT, now)
                    .set(FOLLOWUP_REMINDER_STATUS, "processing");

            Enquiry claimed = mongoTemplate.findAndModify(
                    claimQuery,
                    claimUpdate,
                    FindAndModifyOptions.options().returnNew(true),
                    Enquiry.class);

            if (claimed == null) {
                break;
            }

            try {
                WhatsAppService.SendResult waRes = whatsAppService.sendFollowUpReminder(claimed);
                if (claimed.getFollowUp() != null) {
                    claimed.getFollowUp().setReminderStatus(waRes.sent() ? "sent" : "failed");
                    claimed.getFollowUp().setReminderMessageId(waRes.messageId());
                    claimed.getFollowUpHistory().add(new Enquiry.FollowUpHistoryEntry(
                            claimed.getFollowUp().getDate(),
                            claimed.getFollowUp().getSlot(),
                            "reminded",
                            "system",
                            now,
                            claimed.getStatus()));
                }
                Enquiry saved = enquiryRepository.save(claimed);

                String slotLabel = claimed.getFollowUp() != null
                        ? timeSlotCatalog.findByKey(claimed.getFollowUp().getSlot())
                                .map(slot -> slot.label())
                                .orElse(claimed.getFollowUp().getSlot())
                        : "";
                String dateDisplay = claimed.getFollowUp() != null
                        ? TimeSlotCatalog.formatDateIst(claimed.getFollowUp().getDate())
                        : "";
                String msg = String.format("Follow-up due now: %s (+91 %s) — %s, %s",
                        saved.getName(), saved.getMobile(), slotLabel, dateDisplay);
                Notification notif = notificationRepository.save(new Notification("FOLLOWUP_DUE", saved.getId(), msg));

                alertStreamService.emitToAdmins("enquiry:due", Map.of(
                        "notification", notif,
                        "enquiry", saved
                ));
            } catch (Exception e) {
                log.error("Failed processing due follow-up for enquiry {}: {}", claimed.getId(), e.getMessage());
            }
        }
    }

    public void retryFailedNewEnquiryWhatsApp() {
        Instant now = Instant.now();
        Query retryQuery = Query.query(new Criteria().andOperator(
                Criteria.where(WA_STATUS).is("failed"),
                Criteria.where(WA_ATTEMPTS).lt(3),
                Criteria.where(WA_NEXT_RETRY_AT).lte(now)
        ));
        List<Enquiry> candidates = mongoTemplate.find(retryQuery, Enquiry.class);
        for (Enquiry enquiry : candidates) {
            Enquiry.WhatsappAlertInfo info = enquiry.getWhatsappAlert();
            if (info == null) continue;
            int nextAttempts = info.getAttempts() + 1;
            WhatsAppService.SendResult res = whatsAppService.sendNewEnquiryAlert(enquiry);
            info.setAttempts(nextAttempts);
            info.setLastAttemptAt(Instant.now());
            if (res.sent()) {
                info.setStatus("sent");
                info.setMessageId(res.messageId());
                info.setError(null);
                info.setNextRetryAt(null);
            } else {
                info.setStatus("failed");
                info.setError(res.error());
                info.setNextRetryAt(nextAttempts < 3 ? EnquiryService.computeNextRetryAt(nextAttempts) : null);
            }
            enquiryRepository.save(enquiry);
        }
    }
}
