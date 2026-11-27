package com.example.backend.model;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "enquiries")
@CompoundIndexes({
        @CompoundIndex(name = "stage_followup_idx", def = "{'stage': 1, 'followUp.startAt': 1}"),
        @CompoundIndex(name = "status_created_idx", def = "{'status': 1, 'createdAt': -1}")
})
public class Enquiry {

    @Id
    private String id;

    private String name;

    @Indexed
    private String mobile;

    private String email;
    private String batch; // "online" | "offline"
    private String status = "new"; // "new" | "interested" | "moderately_interested" | "not_interested"
    private String stage = "open"; // "open" | "scheduled" | "due" | "closed"

    private FollowUpInfo followUp;
    private List<FollowUpHistoryEntry> followUpHistory = new ArrayList<>();
    private List<StatusHistoryEntry> statusHistory = new ArrayList<>();
    private WhatsappAlertInfo whatsappAlert;

    private int submissionCount = 1;
    private Instant lastSubmittedAt;
    private String source = "website";
    private String notes = "";
    private String remarks = "";

    @CreatedDate
    private Instant createdAt;

    @LastModifiedDate
    private Instant updatedAt;

    public static class FollowUpInfo {
        private String date; // YYYY-MM-DD in Asia/Kolkata
        private String slot; // slot key from shared/timeSlots.json
        private Instant startAt; // UTC
        private Instant reminderSentAt;
        private String reminderStatus;
        private String reminderMessageId;

        public String getDate() { return date; }
        public void setDate(String date) { this.date = date; }
        public String getSlot() { return slot; }
        public void setSlot(String slot) { this.slot = slot; }
        public Instant getStartAt() { return startAt; }
        public void setStartAt(Instant startAt) { this.startAt = startAt; }
        public Instant getReminderSentAt() { return reminderSentAt; }
        public void setReminderSentAt(Instant reminderSentAt) { this.reminderSentAt = reminderSentAt; }
        public String getReminderStatus() { return reminderStatus; }
        public void setReminderStatus(String reminderStatus) { this.reminderStatus = reminderStatus; }
        public String getReminderMessageId() { return reminderMessageId; }
        public void setReminderMessageId(String reminderMessageId) { this.reminderMessageId = reminderMessageId; }
    }

    public static class FollowUpHistoryEntry {
        private String date;
        private String slot;
        private String action; // "scheduled" | "rescheduled" | "cancelled" | "reminded"
        private String by;
        private Instant at;
        private String outcomeStatus;

        public FollowUpHistoryEntry() {}

        public FollowUpHistoryEntry(String date, String slot, String action, String by, Instant at, String outcomeStatus) {
            this.date = date;
            this.slot = slot;
            this.action = action;
            this.by = by;
            this.at = at;
            this.outcomeStatus = outcomeStatus;
        }

        public String getDate() { return date; }
        public void setDate(String date) { this.date = date; }
        public String getSlot() { return slot; }
        public void setSlot(String slot) { this.slot = slot; }
        public String getAction() { return action; }
        public void setAction(String action) { this.action = action; }
        public String getBy() { return by; }
        public void setBy(String by) { this.by = by; }
        public Instant getAt() { return at; }
        public void setAt(Instant at) { this.at = at; }
        public String getOutcomeStatus() { return outcomeStatus; }
        public void setOutcomeStatus(String outcomeStatus) { this.outcomeStatus = outcomeStatus; }
    }

    public static class StatusHistoryEntry {
        private String from;
        private String to;
        private String changedBy;
        private Instant changedAt;

        public StatusHistoryEntry() {}

        public StatusHistoryEntry(String from, String to, String changedBy, Instant changedAt) {
            this.from = from;
            this.to = to;
            this.changedBy = changedBy;
            this.changedAt = changedAt;
        }

        public String getFrom() { return from; }
        public void setFrom(String from) { this.from = from; }
        public String getTo() { return to; }
        public void setTo(String to) { this.to = to; }
        public String getChangedBy() { return changedBy; }
        public void setChangedBy(String changedBy) { this.changedBy = changedBy; }
        public Instant getChangedAt() { return changedAt; }
        public void setChangedAt(Instant changedAt) { this.changedAt = changedAt; }
    }

    public static class WhatsappAlertInfo {
        private String status; // "sent" | "failed" | "pending"
        private String messageId;
        private String error;
        private int attempts;
        private Instant nextRetryAt;
        private Instant lastAttemptAt;

        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public String getMessageId() { return messageId; }
        public void setMessageId(String messageId) { this.messageId = messageId; }
        public String getError() { return error; }
        public void setError(String error) { this.error = error; }
        public int getAttempts() { return attempts; }
        public void setAttempts(int attempts) { this.attempts = attempts; }
        public Instant getNextRetryAt() { return nextRetryAt; }
        public void setNextRetryAt(Instant nextRetryAt) { this.nextRetryAt = nextRetryAt; }
        public Instant getLastAttemptAt() { return lastAttemptAt; }
        public void setLastAttemptAt(Instant lastAttemptAt) { this.lastAttemptAt = lastAttemptAt; }
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getMobile() { return mobile; }
    public void setMobile(String mobile) { this.mobile = mobile; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getBatch() { return batch; }
    public void setBatch(String batch) { this.batch = batch; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getStage() { return stage; }
    public void setStage(String stage) { this.stage = stage; }
    public FollowUpInfo getFollowUp() { return followUp; }
    public void setFollowUp(FollowUpInfo followUp) { this.followUp = followUp; }
    public List<FollowUpHistoryEntry> getFollowUpHistory() { return followUpHistory; }
    public void setFollowUpHistory(List<FollowUpHistoryEntry> followUpHistory) { this.followUpHistory = followUpHistory; }
    public List<StatusHistoryEntry> getStatusHistory() { return statusHistory; }
    public void setStatusHistory(List<StatusHistoryEntry> statusHistory) { this.statusHistory = statusHistory; }
    public WhatsappAlertInfo getWhatsappAlert() { return whatsappAlert; }
    public void setWhatsappAlert(WhatsappAlertInfo whatsappAlert) { this.whatsappAlert = whatsappAlert; }
    public int getSubmissionCount() { return submissionCount; }
    public void setSubmissionCount(int submissionCount) { this.submissionCount = submissionCount; }
    public Instant getLastSubmittedAt() { return lastSubmittedAt; }
    public void setLastSubmittedAt(Instant lastSubmittedAt) { this.lastSubmittedAt = lastSubmittedAt; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public String getRemarks() {
        return (remarks != null && !remarks.isBlank()) ? remarks : (notes != null ? notes : "");
    }
    public void setRemarks(String remarks) {
        this.remarks = remarks != null ? remarks : "";
        this.notes = this.remarks;
    }
    public String getNotes() { return getRemarks(); }
    public void setNotes(String notes) { setRemarks(notes); }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
