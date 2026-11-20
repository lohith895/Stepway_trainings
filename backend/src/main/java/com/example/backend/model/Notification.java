package com.example.backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "notifications")
public class Notification {

    @Id
    private String id;

    private String type; // "NEW_ENQUIRY" | "FOLLOWUP_DUE"
    private String enquiryId;
    private String message;

    @Indexed
    private boolean read = false;

    private Instant createdAt = Instant.now();

    public Notification() {}

    public Notification(String type, String enquiryId, String message) {
        this.type = type;
        this.enquiryId = enquiryId;
        this.message = message;
        this.read = false;
        this.createdAt = Instant.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getEnquiryId() { return enquiryId; }
    public void setEnquiryId(String enquiryId) { this.enquiryId = enquiryId; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public boolean isRead() { return read; }
    public void setRead(boolean read) { this.read = read; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
