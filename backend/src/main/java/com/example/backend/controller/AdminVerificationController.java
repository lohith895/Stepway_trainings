package com.example.backend.controller;

import com.example.backend.model.VerificationApplication;
import com.example.backend.service.VerificationService;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/admin/applications")
@RequiredArgsConstructor
public class AdminVerificationController {

    private final VerificationService verificationService;

    @GetMapping
    public ResponseEntity<List<VerificationApplication>> getAllApplications() {
        return ResponseEntity.ok(verificationService.getAllApplications());
    }

    @PostMapping("/sync")
    public ResponseEntity<Map<String, Object>> syncFromGstPortal() {
        int imported = verificationService.syncFromGstPortal();
        List<VerificationApplication> applications = verificationService.getAllApplications();
        return ResponseEntity.ok(Map.of(
                "importedCount", imported,
                "applications", applications
        ));
    }

    @Data
    public static class SubmitApplicationRequest {
        private String applicationId;
        private String applicantName;
        private String dob;
        private String email;
        private String phone;
        private String course;
        private String businessName;
        private String panNumber;
        private String state;
        private String district;
        private String documentType;
        private String documentNumber;
        private String rawDocumentNumber;
        private String documentFileName;
        private Integer documentPages;
        private String documentBase64;
        private String documentUrl;
        private String extractedName;
        private String extractedDob;
        private String extractedDocNumber;
        private Boolean autoStartAutomation;
    }

    @PostMapping("/submit")
    public ResponseEntity<?> submitApplication(@RequestBody SubmitApplicationRequest req) {
        try {
            String appCourse = req.getCourse() != null && !req.getCourse().isBlank()
                    ? req.getCourse()
                    : (req.getBusinessName() != null ? req.getBusinessName() : "Goods and Services Tax Registration");

            VerificationApplication app = VerificationApplication.builder()
                    .applicationId(req.getApplicationId())
                    .applicantName(req.getApplicantName())
                    .dob(req.getDob() != null ? req.getDob() : "14 Mar 2002")
                    .email(req.getEmail())
                    .phone(req.getPhone())
                    .course(appCourse)
                    .businessName(req.getBusinessName())
                    .panNumber(req.getPanNumber())
                    .state(req.getState())
                    .district(req.getDistrict())
                    .documentType(req.getDocumentType() != null ? req.getDocumentType() : "Government ID proof")
                    .documentNumber(req.getDocumentNumber())
                    .rawDocumentNumber(req.getRawDocumentNumber() != null ? req.getRawDocumentNumber() : req.getDocumentNumber())
                    .documentFileName(req.getDocumentFileName() != null ? req.getDocumentFileName() : "identity_document.pdf")
                    .documentPages(req.getDocumentPages() != null ? req.getDocumentPages() : 2)
                    .documentBase64(req.getDocumentBase64())
                    .documentUrl(req.getDocumentUrl())
                    .extractedName(req.getExtractedName())
                    .extractedDob(req.getExtractedDob())
                    .extractedDocNumber(req.getExtractedDocNumber())
                    .build();

            boolean autoStart = req.getAutoStartAutomation() == null || Boolean.TRUE.equals(req.getAutoStartAutomation());
            VerificationApplication saved = verificationService.submitApplication(app, autoStart);
            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            log.error("Error creating verification application: {}", e.getMessage(), e);
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/{applicationId}")
    public ResponseEntity<?> getApplication(@PathVariable String applicationId) {
        return verificationService.getApplicationById(applicationId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @Data
    public static class AutomationStartRequest {
        private Boolean fastForward;
    }

    @PostMapping("/{applicationId}/automation/start")
    public ResponseEntity<?> startAutomation(
            @PathVariable String applicationId,
            @RequestBody(required = false) AutomationStartRequest request) {
        boolean fast = request != null && Boolean.TRUE.equals(request.getFastForward());
        try {
            return ResponseEntity.ok(verificationService.startAutomation(applicationId, fast));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @Data
    public static class ResubmissionRequestPayload {
        private List<String> mismatchFields;
        private String instructions;
        private String officerName;
    }

    @PostMapping("/{applicationId}/resubmission")
    public ResponseEntity<?> requestResubmission(
            @PathVariable String applicationId,
            @RequestBody ResubmissionRequestPayload payload) {
        try {
            String officer = payload.getOfficerName() != null && !payload.getOfficerName().isBlank()
                    ? payload.getOfficerName()
                    : "A. Lohith";
            return ResponseEntity.ok(verificationService.requestResubmission(
                    applicationId,
                    payload.getMismatchFields(),
                    payload.getInstructions(),
                    officer));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @Data
    public static class ApprovalPayload {
        private String remarks;
        private String officerName;
    }

    @PostMapping("/{applicationId}/approve")
    public ResponseEntity<?> approveApplication(
            @PathVariable String applicationId,
            @RequestBody(required = false) ApprovalPayload payload) {
        try {
            String officer = payload != null && payload.getOfficerName() != null && !payload.getOfficerName().isBlank()
                    ? payload.getOfficerName()
                    : "A. Lohith";
            String remarks = payload != null ? payload.getRemarks() : "Approved by verification officer";
            return ResponseEntity.ok(verificationService.approveApplication(applicationId, remarks, officer));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @Data
    public static class ApplicantResubmitPayload {
        private String applicantName;
        private String dob;
        private String documentNumber;
        private String documentFileName;
        private Boolean autoStartVerification;
    }

    @PostMapping("/{applicationId}/applicant-resubmit")
    public ResponseEntity<?> applicantResubmit(
            @PathVariable String applicationId,
            @RequestBody ApplicantResubmitPayload payload) {
        try {
            boolean autoStart = payload.getAutoStartVerification() == null
                    || Boolean.TRUE.equals(payload.getAutoStartVerification());
            return ResponseEntity.ok(verificationService.handleApplicantResubmission(
                    applicationId,
                    payload.getApplicantName(),
                    payload.getDob(),
                    payload.getDocumentNumber(),
                    payload.getDocumentFileName(),
                    autoStart));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}

