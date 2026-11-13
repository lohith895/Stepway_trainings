package com.example.backend.dto;

public class EmailRequest {
    private String to;
    private String subject;
    private String message;
    private String senderName;

    public EmailRequest() {
    }

    public EmailRequest(String to, String subject, String message, String senderName) {
        this.to = to;
        this.subject = subject;
        this.message = message;
        this.senderName = senderName;
    }

    public String getTo() { return to; }
    public void setTo(String to) { this.to = to; }
    public String getSubject() { return subject; }
    public void setSubject(String subject) { this.subject = subject; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public String getSenderName() { return senderName; }
    public void setSenderName(String senderName) { this.senderName = senderName; }
}
