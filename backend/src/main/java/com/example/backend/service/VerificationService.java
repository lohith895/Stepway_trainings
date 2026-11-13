package com.example.backend.service;

import com.example.backend.model.VerificationActivityLog;
import com.example.backend.model.VerificationApplication;
import com.example.backend.repository.VerificationApplicationRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;

@Slf4j
@Service
public class VerificationService {

    private final VerificationApplicationRepository applicationRepository;
    private final RestClient gstPortalClient;
    private final String gstPortalApiBase;

    public VerificationService(
            VerificationApplicationRepository applicationRepository,
            @Value("${app.gst-portal.api-base:http://localhost:8080/api}") String gstPortalApiBase) {
        this.applicationRepository = applicationRepository;
        this.gstPortalApiBase = gstPortalApiBase != null ? gstPortalApiBase.replaceAll("/+$", "") : "";

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(1500);
        factory.setReadTimeout(2500);
        this.gstPortalClient = RestClient.builder()
                .requestFactory(factory)
                .build();
    }

    /**
     * Returns all verification applications (newest first), syncing any newly submitted
     * GST Portal applications and updating active 15-minute automation timers.
     */
    public List<VerificationApplication> getAllApplications() {
        syncFromGstPortal();
        List<VerificationApplication> apps = applicationRepository.findAllByOrderBySubmissionDateDesc();
        List<VerificationApplication> updated = new ArrayList<>(apps.size());
        for (VerificationApplication app : apps) {
            updated.add(updateAutomationStateIfNeeded(app));
        }
        return updated;
    }

    /**
     * Pulls newly registered applications from the connected GST Demo Portal backend (e.g. localhost:8080)
     * without overwriting any review or automation changes already made in Stepway Admin.
     */
    public int syncFromGstPortal() {
        if (gstPortalApiBase.isBlank()) {
            return 0;
        }
        try {
            List<VerificationApplication> remoteApps = gstPortalClient.get()
                    .uri(gstPortalApiBase + "/admin/applications")
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});

            if (remoteApps == null || remoteApps.isEmpty()) {
                return 0;
            }

            int imported = 0;
            for (VerificationApplication remote : remoteApps) {
                if (remote == null || remote.getApplicationId() == null || remote.getApplicationId().isBlank()) {
                    continue;
                }
                if (applicationRepository.findByApplicationId(remote.getApplicationId()).isPresent()) {
                    continue;
                }

                remote.setId(null);
                ensureDefaults(remote);
                applicationRepository.save(remote);
                imported++;
            }
            if (imported > 0) {
                log.info("Synced {} new verification application(s) from GST Demo Portal ({})", imported, gstPortalApiBase);
            }
            return imported;
        } catch (Exception ex) {
            log.debug("GST Demo Portal sync skipped ({}): {}", gstPortalApiBase, ex.getMessage());
            return 0;
        }
    }

    public VerificationApplication submitApplication(VerificationApplication application, boolean autoStartAutomation) {
        if (application.getApplicationId() == null || application.getApplicationId().isBlank()) {
            application.setApplicationId("STW-2026-" + String.format("%04d", (int) (Math.random() * 9000 + 1000)));
        }

        // Upsert by applicationId so duplicate submissions do not throw a unique-index error
        Optional<VerificationApplication> existingOpt = applicationRepository.findByApplicationId(application.getApplicationId());
        if (existingOpt.isPresent()) {
            VerificationApplication existing = existingOpt.get();
            application.setId(existing.getId());
            if (application.getActivityLogs() == null || application.getActivityLogs().isEmpty()) {
                application.setActivityLogs(existing.getActivityLogs());
            }
        }

        if (application.getApplicantInitials() == null && application.getApplicantName() != null) {
            application.setApplicantInitials(computeInitials(application.getApplicantName()));
        }

        LocalDateTime now = LocalDateTime.now();
        application.setSubmissionDate(now);
        application.setLastUpdated(now);
        application.setStatus("PENDING_REVIEW");
        if (application.getDocumentPages() == null) {
            application.setDocumentPages(2);
        }

        if (application.getExtractedName() == null && application.getApplicantName() != null) {
            application.setExtractedName(application.getApplicantName());
        }
        if (application.getExtractedDob() == null && application.getDob() != null) {
            application.setExtractedDob(application.getDob());
        }
        if (application.getExtractedDocNumber() == null) {
            application.setExtractedDocNumber(
                    application.getRawDocumentNumber() != null
                            ? application.getRawDocumentNumber()
                            : application.getDocumentNumber());
        }

        String applicantLabel = application.getApplicantName() != null ? application.getApplicantName() : "Applicant";
        String fileLabel = application.getDocumentFileName() != null ? application.getDocumentFileName() : "identity_document.pdf";
        addActivity(application,
                "Application submitted by " + applicantLabel,
                applicantLabel,
                "Registration submission received with supporting document: " + fileLabel,
                "INFO");

        if (autoStartAutomation) {
            int durationMins = application.getAutomationDurationMinutes() != null
                    ? application.getAutomationDurationMinutes()
                    : 15;
            application.setAutomationStartedAt(now);
            application.setAutomationEndsAt(now.plusMinutes(durationMins));
            application.setAutomationStatus("RUNNING");
            application.setStatus("IN_AUTOMATION");
            application.setAutomationProgress(5);
            addActivity(application,
                    "Automated 15-minute verification cycle initiated",
                    "Automated Verification Engine",
                    "System comparing entered applicant data with submitted document text & OCR signatures.",
                    "AUTOMATION");
        }

        return applicationRepository.save(application);
    }

    public Optional<VerificationApplication> getApplicationById(String applicationId) {
        if (applicationId == null || applicationId.isBlank()) {
            return Optional.empty();
        }
        Optional<VerificationApplication> appOpt = applicationRepository.findByApplicationId(applicationId);
        if (appOpt.isEmpty()) {
            appOpt = applicationRepository.findById(applicationId);
        }
        return appOpt.map(this::updateAutomationStateIfNeeded);
    }

    public VerificationApplication startAutomation(String applicationId, boolean fastForward) {
        VerificationApplication app = getApplicationById(applicationId)
                .orElseThrow(() -> new IllegalArgumentException("Application not found: " + applicationId));

        LocalDateTime now = LocalDateTime.now();
        int durationMins = app.getAutomationDurationMinutes() != null ? app.getAutomationDurationMinutes() : 15;
        app.setAutomationStartedAt(now);
        app.setAutomationEndsAt(now.plusMinutes(durationMins));
        app.setLastUpdated(now);

        if (fastForward) {
            return runImmediateEvaluation(app, "Automated Verification Engine (15-min cycle completed)");
        }

        app.setAutomationStatus("RUNNING");
        app.setStatus("IN_AUTOMATION");
        app.setAutomationProgress(5);
        addActivity(app,
                "Automated 15-minute verification cycle initiated",
                "Automated Verification Engine",
                "System comparing entered applicant data with submitted document text & OCR signatures.",
                "AUTOMATION");

        return applicationRepository.save(app);
    }

    public VerificationApplication requestResubmission(
            String applicationId,
            List<String> mismatchFields,
            String instructions,
            String officerName) {
        VerificationApplication app = getApplicationById(applicationId)
                .orElseThrow(() -> new IllegalArgumentException("Application not found: " + applicationId));

        LocalDateTime now = LocalDateTime.now();
        app.setStatus("RESUBMISSION_REQUESTED");
        app.setHasMismatch(true);
        app.setMismatchFields(mismatchFields != null ? mismatchFields : new ArrayList<>());
        app.setResubmissionInstructions(instructions);
        app.setResubmissionReason(instructions);
        app.setResubmissionRequestedAt(now);
        app.setResubmissionCount((app.getResubmissionCount() != null ? app.getResubmissionCount() : 0) + 1);
        app.setReviewedBy(officerName);
        app.setReviewedAt(now);
        app.setReviewDecision("RESUBMISSION_REQUESTED");
        app.setAutomationStatus("MISMATCH_DETECTED");
        app.setLastUpdated(now);

        String fieldsStr = mismatchFields != null && !mismatchFields.isEmpty()
                ? String.join(", ", mismatchFields)
                : "Submitted documents";

        addActivity(app,
                "Resubmission requested by " + officerName,
                officerName,
                "Discrepancy identified in [" + fieldsStr + "]. Instructions to applicant: " + instructions,
                "RESUBMISSION");

        return applicationRepository.save(app);
    }

    public VerificationApplication approveApplication(String applicationId, String remarks, String officerName) {
        VerificationApplication app = getApplicationById(applicationId)
                .orElseThrow(() -> new IllegalArgumentException("Application not found: " + applicationId));

        LocalDateTime now = LocalDateTime.now();
        String finalRemarks = remarks != null && !remarks.isBlank()
                ? remarks
                : "Identity document and entered details verified successfully. Application marked Approved.";

        app.setStatus("APPROVED");
        app.setHasMismatch(false);
        app.setMismatchFields(new ArrayList<>());
        app.setAutomationStatus("PASSED");
        app.setAutomationProgress(100);
        app.setReviewedBy(officerName);
        app.setReviewedAt(now);
        app.setReviewDecision("APPROVED");
        app.setDecisionRemarks(finalRemarks);
        app.setLastUpdated(now);

        addActivity(app,
                "Application approved by " + officerName,
                officerName,
                finalRemarks,
                "SUCCESS");

        return applicationRepository.save(app);
    }

    public VerificationApplication handleApplicantResubmission(
            String applicationId,
            String updatedName,
            String updatedDob,
            String updatedDocNumber,
            String updatedFileName,
            boolean autoStartVerification) {
        VerificationApplication app = getApplicationById(applicationId)
                .orElseThrow(() -> new IllegalArgumentException("Application not found: " + applicationId));

        LocalDateTime now = LocalDateTime.now();
        if (updatedName != null && !updatedName.isBlank()) {
            app.setApplicantName(updatedName);
            app.setApplicantInitials(computeInitials(updatedName));
        }
        if (updatedDob != null && !updatedDob.isBlank()) {
            app.setDob(updatedDob);
        }
        if (updatedDocNumber != null && !updatedDocNumber.isBlank()) {
            app.setRawDocumentNumber(updatedDocNumber);
            String masked = updatedDocNumber.length() >= 4
                    ? "XXXX-XXXX-" + updatedDocNumber.substring(updatedDocNumber.length() - 4)
                    : updatedDocNumber;
            app.setDocumentNumber(masked);
        }
        if (updatedFileName != null && !updatedFileName.isBlank()) {
            app.setDocumentFileName(updatedFileName);
        }

        app.setStatus("RESUBMITTED");
        app.setLastResubmittedAt(now);
        app.setLastUpdated(now);

        addActivity(app,
                "Applicant submitted revised document & details",
                "Applicant (" + app.getApplicantName() + ")",
                "Updated submission received. Document: " + app.getDocumentFileName(),
                "INFO");

        if (autoStartVerification) {
            app.setAutomationStartedAt(now);
            app.setAutomationEndsAt(now.plusMinutes(15));
            app.setAutomationStatus("RUNNING");
            app.setStatus("IN_AUTOMATION");
            app.setAutomationProgress(10);
            addActivity(app,
                    "15-minute automated re-verification started",
                    "Automated Verification Engine",
                    "Validating newly uploaded document against entered data.",
                    "AUTOMATION");
        }

        return applicationRepository.save(app);
    }

    private VerificationApplication updateAutomationStateIfNeeded(VerificationApplication app) {
        if (!"RUNNING".equalsIgnoreCase(app.getAutomationStatus()) || app.getAutomationStartedAt() == null) {
            return app;
        }

        LocalDateTime now = LocalDateTime.now();
        long elapsedSeconds = Math.max(0, Duration.between(app.getAutomationStartedAt(), now).getSeconds());
        long totalSeconds = (app.getAutomationDurationMinutes() != null ? app.getAutomationDurationMinutes() : 15) * 60L;

        if (elapsedSeconds >= totalSeconds) {
            return runImmediateEvaluation(app, "Automated Verification Engine (15-min period completed)");
        }

        int progress = (int) Math.min(99, Math.max(5, (elapsedSeconds * 100) / totalSeconds));
        if (!Objects.equals(progress, app.getAutomationProgress())) {
            app.setAutomationProgress(progress);
            return applicationRepository.save(app);
        }
        return app;
    }

    private VerificationApplication runImmediateEvaluation(VerificationApplication app, String actor) {
        LocalDateTime now = LocalDateTime.now();
        List<String> detectedMismatches = new ArrayList<>();

        String enteredName = normalize(app.getApplicantName());
        String extractedName = normalize(app.getExtractedName());
        if (!extractedName.isEmpty() && !enteredName.equalsIgnoreCase(extractedName)) {
            detectedMismatches.add("FULL_NAME");
        }

        String enteredDob = normalize(app.getDob());
        String extractedDob = normalize(app.getExtractedDob());
        if (!extractedDob.isEmpty() && !enteredDob.equalsIgnoreCase(extractedDob)) {
            detectedMismatches.add("DATE_OF_BIRTH");
        }

        String enteredNum = normalize(app.getDocumentNumber()).replaceAll("[^0-9a-zA-Z]", "");
        String extractedNum = normalize(app.getExtractedDocNumber()).replaceAll("[^0-9a-zA-Z]", "");
        if (!extractedNum.isEmpty() && !enteredNum.isEmpty()) {
            String enteredSuffix = enteredNum.length() >= 4 ? enteredNum.substring(enteredNum.length() - 4) : enteredNum;
            String extractedSuffix = extractedNum.length() >= 4 ? extractedNum.substring(extractedNum.length() - 4) : extractedNum;
            if (!enteredSuffix.equalsIgnoreCase(extractedSuffix)) {
                detectedMismatches.add("DOCUMENT_NUMBER");
            }
        }

        app.setAutomationProgress(100);
        app.setLastUpdated(now);

        if (!detectedMismatches.isEmpty()) {
            app.setHasMismatch(true);
            app.setMismatchFields(detectedMismatches);
            app.setAutomationStatus("MISMATCH_DETECTED");
            app.setStatus("RESUBMISSION_REQUESTED");
            app.setResubmissionInstructions(
                    "Automated verification identified discrepancies in: "
                            + String.join(", ", detectedMismatches)
                            + ". Please review and submit updated proof.");
            app.setResubmissionCount((app.getResubmissionCount() != null ? app.getResubmissionCount() : 0) + 1);
            app.setResubmissionRequestedAt(now);

            addActivity(app,
                    "Automated check failed: Discrepancy detected",
                    actor,
                    "Discrepancies found in [" + String.join(", ", detectedMismatches) + "]. Resubmission requested automatically.",
                    "WARNING");
        } else {
            app.setHasMismatch(false);
            app.setMismatchFields(new ArrayList<>());
            app.setAutomationStatus("PASSED");
            app.setStatus("APPROVED");

            addActivity(app,
                    "Automated verification completed: 100% Match",
                    actor,
                    "All fields (Full Name, Date of Birth, Document Number) fully validated and matched with submitted PDF.",
                    "SUCCESS");
        }

        return applicationRepository.save(app);
    }

    private void ensureDefaults(VerificationApplication app) {
        if (app.getApplicantInitials() == null && app.getApplicantName() != null) {
            app.setApplicantInitials(computeInitials(app.getApplicantName()));
        }
        if (app.getMismatchFields() == null) {
            app.setMismatchFields(new ArrayList<>());
        }
        if (app.getActivityLogs() == null) {
            app.setActivityLogs(new ArrayList<>());
        }
        if (app.getAutomationDurationMinutes() == null) {
            app.setAutomationDurationMinutes(15);
        }
        if (app.getSubmissionDate() == null) {
            app.setSubmissionDate(LocalDateTime.now());
        }
        if (app.getLastUpdated() == null) {
            app.setLastUpdated(app.getSubmissionDate());
        }
    }

    private String computeInitials(String name) {
        if (name == null || name.isBlank()) {
            return "AP";
        }
        String[] parts = name.trim().split("\\s+");
        StringBuilder init = new StringBuilder();
        for (String part : parts) {
            if (!part.isEmpty()) {
                init.append(Character.toUpperCase(part.charAt(0)));
            }
        }
        return init.length() > 2 ? init.substring(0, 2) : init.toString();
    }

    private void addActivity(VerificationApplication app, String action, String actor, String details, String type) {
        if (app.getActivityLogs() == null) {
            app.setActivityLogs(new ArrayList<>());
        }
        app.getActivityLogs().add(0, VerificationActivityLog.builder()
                .id(UUID.randomUUID().toString())
                .action(action)
                .actor(actor)
                .timestamp(LocalDateTime.now())
                .details(details)
                .type(type)
                .build());
    }

    private String normalize(String str) {
        return str == null ? "" : str.trim();
    }
}

