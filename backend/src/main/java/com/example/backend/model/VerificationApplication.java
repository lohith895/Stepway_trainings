package com.example.backend.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "verification_applications")
public class VerificationApplication {
    @Id
    private String id;

    @Indexed(unique = true)
    private String applicationId;

    private String applicantName;
    private String applicantInitials;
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
    private String documentUrl;
    private String documentBase64;

    // Extracted / OCR reference document fields
    private String extractedName;
    private String extractedDob;
    private String extractedDocNumber;
    private String extractedDocType;

    // Status: "PENDING_REVIEW", "IN_AUTOMATION", "RESUBMISSION_REQUESTED", "RESUBMITTED", "APPROVED", "REJECTED"
    private String status;

    private LocalDateTime submissionDate;
    private LocalDateTime lastUpdated;

    // 15-Minute Automation verification state
    private LocalDateTime automationStartedAt;
    private LocalDateTime automationEndsAt;
    @Builder.Default
    private Integer automationDurationMinutes = 15;
    @Builder.Default
    private String automationStatus = "READY_TO_RUN"; // "READY_TO_RUN", "RUNNING", "PASSED", "MISMATCH_DETECTED", "COMPLETED"
    @Builder.Default
    private Integer automationProgress = 0;
    private Boolean hasMismatch;
    @Builder.Default
    private List<String> mismatchFields = new ArrayList<>();
    private String mismatchNotes;

    // Resubmission details
    @Builder.Default
    private Integer resubmissionCount = 0;
    private LocalDateTime resubmissionRequestedAt;
    private String resubmissionReason;
    private String resubmissionInstructions;
    private LocalDateTime lastResubmittedAt;

    // Reviewer decision details
    private String reviewedBy;
    private LocalDateTime reviewedAt;
    private String reviewDecision;
    private String decisionRemarks;

    // History and audit trail
    @Builder.Default
    private List<VerificationActivityLog> activityLogs = new ArrayList<>();
}

