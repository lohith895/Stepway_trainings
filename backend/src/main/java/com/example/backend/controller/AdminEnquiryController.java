package com.example.backend.controller;

import com.example.backend.config.TimeSlotCatalog;
import com.example.backend.model.Enquiry;
import com.example.backend.model.Notification;
import com.example.backend.model.User;
import com.example.backend.repository.NotificationRepository;
import com.example.backend.repository.UserRepository;
import com.example.backend.service.AdminAlertStreamService;
import com.example.backend.service.EnquiryService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminEnquiryController {

    private final EnquiryService enquiryService;
    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final AdminAlertStreamService alertStreamService;
    private final TimeSlotCatalog timeSlotCatalog;

    public AdminEnquiryController(
            EnquiryService enquiryService,
            NotificationRepository notificationRepository,
            UserRepository userRepository,
            AdminAlertStreamService alertStreamService,
            TimeSlotCatalog timeSlotCatalog) {
        this.enquiryService = enquiryService;
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.alertStreamService = alertStreamService;
        this.timeSlotCatalog = timeSlotCatalog;
    }

    private User requireAdmin(String headerEmail, String headerToken, String queryEmail, String queryToken) {
        String email = (headerEmail != null && !headerEmail.isBlank()) ? headerEmail : queryEmail;
        String token = (headerToken != null && !headerToken.isBlank()) ? headerToken : queryToken;

        if (email == null || email.isBlank() || token == null || token.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Admin authentication required.");
        }
        User user = userRepository.findByEmailIgnoreCase(email.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Admin account not found."));
        if (!"ADMIN".equalsIgnoreCase(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Admin role required.");
        }
        if (user.getActiveSessionToken() == null || !user.getActiveSessionToken().equals(token.trim())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session expired or signed in elsewhere.");
        }
        return user;
    }

    @GetMapping(value = "/enquiries/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamAdminAlerts(
            @RequestHeader(value = "X-Admin-Email", required = false) String headerEmail,
            @RequestHeader(value = "X-Admin-Token", required = false) String headerToken,
            @RequestParam(required = false) String email,
            @RequestParam(required = false) String token) {
        requireAdmin(headerEmail, headerToken, email, token);
        return alertStreamService.registerAdminStream();
    }

    @GetMapping("/enquiries")
    public ResponseEntity<Map<String, Object>> listEnquiries(
            @RequestHeader(value = "X-Admin-Email", required = false) String headerEmail,
            @RequestHeader(value = "X-Admin-Token", required = false) String headerToken,
            @RequestParam(required = false) List<String> status,
            @RequestParam(required = false) String stage,
            @RequestParam(required = false) String batch,
            @RequestParam(required = false) String followUpDate,
            @RequestParam(required = false) String followUpFrom,
            @RequestParam(required = false) String followUpTo,
            @RequestParam(required = false) String followUpSlot,
            @RequestParam(required = false) String enquiryFrom,
            @RequestParam(required = false) String enquiryTo,
            @RequestParam(required = false) String search,
            @RequestParam(required = false, defaultValue = "newest") String sort,
            @RequestParam(required = false, defaultValue = "0") int page,
            @RequestParam(required = false, defaultValue = "20") int size) {
        requireAdmin(headerEmail, headerToken, null, null);
        return ResponseEntity.ok(enquiryService.queryEnquiries(
                status, stage, batch, followUpDate, followUpFrom, followUpTo,
                followUpSlot, enquiryFrom, enquiryTo, search, sort, page, size));
    }

    @GetMapping("/enquiries/export")
    public void exportEnquiriesCsv(
            @RequestHeader(value = "X-Admin-Email", required = false) String headerEmail,
            @RequestHeader(value = "X-Admin-Token", required = false) String headerToken,
            @RequestParam(required = false) String email,
            @RequestParam(required = false) String token,
            @RequestParam(required = false) List<String> status,
            @RequestParam(required = false) String stage,
            @RequestParam(required = false) String batch,
            @RequestParam(required = false) String followUpDate,
            @RequestParam(required = false) String followUpFrom,
            @RequestParam(required = false) String followUpTo,
            @RequestParam(required = false) String followUpSlot,
            @RequestParam(required = false) String enquiryFrom,
            @RequestParam(required = false) String enquiryTo,
            @RequestParam(required = false) String search,
            @RequestParam(required = false, defaultValue = "newest") String sort,
            HttpServletResponse response) throws IOException {
        requireAdmin(headerEmail, headerToken, email, token);
        List<Enquiry> rows = enquiryService.exportFiltered(
                status, stage, batch, followUpDate, followUpFrom, followUpTo,
                followUpSlot, enquiryFrom, enquiryTo, search, sort);

        response.setContentType("text/csv; charset=UTF-8");
        response.setHeader(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"stepway-enquiries.csv\"");

        StringBuilder sb = new StringBuilder();
        sb.append("Name,Mobile,Email,Batch,Status,Stage,Remarks,Follow-up Date,Follow-up Slot,Submissions,Enquiry Time (IST)\n");
        for (Enquiry e : rows) {
            String fDate = e.getFollowUp() != null && e.getFollowUp().getDate() != null
                    ? TimeSlotCatalog.formatDateIst(e.getFollowUp().getDate())
                    : "";
            String fSlot = e.getFollowUp() != null && e.getFollowUp().getSlot() != null
                    ? timeSlotCatalog.findByKey(e.getFollowUp().getSlot())
                            .map(slot -> slot.label())
                            .orElse(e.getFollowUp().getSlot())
                    : "";
            String enqIst = TimeSlotCatalog.formatInstantIst(e.getCreatedAt());
            sb.append(csvCell(e.getName())).append(',')
              .append(csvCell("+91 " + e.getMobile())).append(',')
              .append(csvCell(e.getEmail())).append(',')
              .append(csvCell(e.getBatch())).append(',')
              .append(csvCell(e.getStatus())).append(',')
              .append(csvCell(e.getStage())).append(',')
              .append(csvCell(e.getRemarks())).append(',')
              .append(csvCell(fDate)).append(',')
              .append(csvCell(fSlot)).append(',')
              .append(e.getSubmissionCount()).append(',')
              .append(csvCell(enqIst)).append('\n');
        }
        response.getOutputStream().write(sb.toString().getBytes(StandardCharsets.UTF_8));
    }

    @PatchMapping("/enquiries/{id}/status")
    public ResponseEntity<Enquiry> updateEnquiryStatus(
            @RequestHeader(value = "X-Admin-Email", required = false) String headerEmail,
            @RequestHeader(value = "X-Admin-Token", required = false) String headerToken,
            @PathVariable String id,
            @RequestBody Map<String, String> body) {
        User admin = requireAdmin(headerEmail, headerToken, null, null);
        return ResponseEntity.ok(enquiryService.updateStatus(id, body.get("status"), admin.getEmail()));
    }

    @PatchMapping("/enquiries/{id}/follow-up")
    public ResponseEntity<Enquiry> scheduleFollowUp(
            @RequestHeader(value = "X-Admin-Email", required = false) String headerEmail,
            @RequestHeader(value = "X-Admin-Token", required = false) String headerToken,
            @PathVariable String id,
            @RequestBody Map<String, String> body) {
        User admin = requireAdmin(headerEmail, headerToken, null, null);
        return ResponseEntity.ok(enquiryService.scheduleFollowUp(
                id, body.get("date"), body.get("slot"), admin.getEmail()));
    }

    @DeleteMapping("/enquiries/{id}/follow-up")
    public ResponseEntity<Enquiry> cancelFollowUp(
            @RequestHeader(value = "X-Admin-Email", required = false) String headerEmail,
            @RequestHeader(value = "X-Admin-Token", required = false) String headerToken,
            @PathVariable String id) {
        User admin = requireAdmin(headerEmail, headerToken, null, null);
        return ResponseEntity.ok(enquiryService.cancelFollowUp(id, admin.getEmail()));
    }

    @DeleteMapping("/enquiries/purge-all")
    public ResponseEntity<Map<String, Object>> purgeAllEnquiries(
            @RequestHeader(value = "X-Admin-Email", required = false) String headerEmail,
            @RequestHeader(value = "X-Admin-Token", required = false) String headerToken) {
        requireAdmin(headerEmail, headerToken, null, null);
        enquiryService.purgeAllEnquiries();
        return ResponseEntity.ok(Map.of("success", true, "message", "All enquiries and notifications have been cleared."));
    }

    @DeleteMapping("/enquiries/{id}")
    public ResponseEntity<Map<String, Object>> deleteEnquiry(
            @RequestHeader(value = "X-Admin-Email", required = false) String headerEmail,
            @RequestHeader(value = "X-Admin-Token", required = false) String headerToken,
            @PathVariable String id) {
        requireAdmin(headerEmail, headerToken, null, null);
        enquiryService.deleteEnquiry(id);
        return ResponseEntity.ok(Map.of("success", true, "message", "Enquiry deleted."));
    }

    @PatchMapping("/enquiries/{id}/remarks")
    public ResponseEntity<Enquiry> updateRemarks(
            @RequestHeader(value = "X-Admin-Email", required = false) String headerEmail,
            @RequestHeader(value = "X-Admin-Token", required = false) String headerToken,
            @PathVariable String id,
            @RequestBody Map<String, String> body) {
        requireAdmin(headerEmail, headerToken, null, null);
        String remarks = body.getOrDefault("remarks", body.getOrDefault("notes", ""));
        return ResponseEntity.ok(enquiryService.updateRemarks(id, remarks));
    }

    @PatchMapping("/enquiries/{id}/reopen")
    public ResponseEntity<Enquiry> reopenEnquiry(
            @RequestHeader(value = "X-Admin-Email", required = false) String headerEmail,
            @RequestHeader(value = "X-Admin-Token", required = false) String headerToken,
            @PathVariable String id) {
        User admin = requireAdmin(headerEmail, headerToken, null, null);
        return ResponseEntity.ok(enquiryService.reopenEnquiry(id, admin.getEmail()));
    }

    @GetMapping("/notifications")
    public ResponseEntity<Map<String, Object>> getNotifications(
            @RequestHeader(value = "X-Admin-Email", required = false) String headerEmail,
            @RequestHeader(value = "X-Admin-Token", required = false) String headerToken) {
        requireAdmin(headerEmail, headerToken, null, null);
        List<Notification> items = notificationRepository.findTop30ByOrderByCreatedAtDesc();
        long unreadNew = notificationRepository.countByTypeAndReadFalse("NEW_ENQUIRY");
        long unreadTotal = notificationRepository.countByReadFalse();
        long dueCount = enquiryService.getQuickCounts().getOrDefault("due", 0L);
        return ResponseEntity.ok(Map.of(
                "items", items,
                "unreadNewEnquiryCount", unreadNew,
                "unreadTotal", unreadTotal,
                "dueCount", dueCount,
                "badgeCount", unreadNew + dueCount
        ));
    }

    @PatchMapping("/notifications/{id}/read")
    public ResponseEntity<Map<String, Object>> markNotificationRead(
            @RequestHeader(value = "X-Admin-Email", required = false) String headerEmail,
            @RequestHeader(value = "X-Admin-Token", required = false) String headerToken,
            @PathVariable String id) {
        requireAdmin(headerEmail, headerToken, null, null);
        if ("all".equalsIgnoreCase(id)) {
            List<Notification> unread = notificationRepository.findByReadFalse();
            unread.forEach(n -> n.setRead(true));
            notificationRepository.saveAll(unread);
        } else {
            notificationRepository.findById(id).ifPresent(n -> {
                n.setRead(true);
                notificationRepository.save(n);
            });
        }
        return ResponseEntity.ok(Map.of("success", true));
    }

    private static String csvCell(String val) {
        String s = val == null ? "" : val.replace("\"", "\"\"");
        if (s.startsWith("=") || s.startsWith("+") || s.startsWith("-") || s.startsWith("@")) {
            s = "'" + s;
        }
        return "\"" + s + "\"";
    }
}
