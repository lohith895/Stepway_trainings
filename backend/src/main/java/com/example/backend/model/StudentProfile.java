package com.example.backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "student_profiles")
public class StudentProfile {

    @Id
    private String id;
    private String name;
    private String email;
    private String trainingId;
    private String course = "Professional Accountant Training Course";
    private String courseType = "All three courses"; // "All three courses", "GST", "Income Tax", "E-way bill"
    private List<String> accessiblePortals = new ArrayList<>(List.of("gst", "incometax", "ewaybill"));
    private String batch = "2026";
    private String status = "Under Review";
    private String ipAddress;
    private List<IpHistoryRecord> ipHistory = new ArrayList<>();
    private String phone;
    private String address;
    private String pincode;
    private String city;
    private String state;
    private String avatarInitials;
    private Boolean paymentVerified = false;
    private Double amountPaid = 0.0;
    private Boolean portalAccessEnabled = false;
    private LocalDateTime updatedAt;

    public StudentProfile() {
    }

    public StudentProfile(String id, String name, String email, String trainingId, String course,
                          String courseType, List<String> accessiblePortals, String batch,
                          String status, String ipAddress, String phone, String address, String pincode,
                          String city, String state, String avatarInitials,
                          Boolean paymentVerified, Double amountPaid, Boolean portalAccessEnabled,
                          LocalDateTime updatedAt) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.trainingId = trainingId;
        this.course = course;
        this.courseType = (courseType != null && !courseType.isBlank()) ? courseType.trim() : "";
        this.accessiblePortals = (accessiblePortals != null && !accessiblePortals.isEmpty())
                ? accessiblePortals : computeAccessiblePortals(this.courseType);
        this.batch = batch;
        this.status = status;
        this.ipAddress = ipAddress;
        this.phone = phone;
        this.address = address;
        this.pincode = pincode;
        this.city = city;
        this.state = state;
        this.avatarInitials = avatarInitials;
        this.paymentVerified = paymentVerified != null ? paymentVerified : false;
        this.amountPaid = amountPaid != null ? amountPaid : 0.0;
        this.portalAccessEnabled = portalAccessEnabled != null ? portalAccessEnabled : "Active".equalsIgnoreCase(status);
        this.updatedAt = updatedAt;
    }

    public static List<String> computeAccessiblePortals(String courseType) {
        if (courseType == null || courseType.isBlank()) {
            return List.of();
        }
        String lower = courseType.trim().toLowerCase();
        if (lower.contains("all") || lower.contains("three")) {
            return List.of("gst", "incometax", "ewaybill");
        }
        List<String> portals = new ArrayList<>();
        if (lower.contains("gst")) {
            portals.add("gst");
        }
        if (lower.contains("income") || lower.contains("tax")) {
            portals.add("incometax");
        }
        if (lower.contains("eway") || lower.contains("e-way") || lower.contains("way bill") || lower.contains("bill")) {
            portals.add("ewaybill");
        }
        return portals;
    }

    public static Builder builder() {
        return new Builder();
    }

    public static class Builder {
        private String id;
        private String name;
        private String email;
        private String trainingId;
        private String course = "Professional Accountant Training Course";
        private String courseType = "";
        private List<String> accessiblePortals;
        private String batch = "2026";
        private String status = "Under Review";
        private String ipAddress;
        private String phone;
        private String address;
        private String pincode;
        private String city;
        private String state;
        private String avatarInitials;
        private Boolean paymentVerified = false;
        private Double amountPaid = 0.0;
        private Boolean portalAccessEnabled = false;
        private LocalDateTime updatedAt;

        public Builder id(String id) { this.id = id; return this; }
        public Builder name(String name) { this.name = name; return this; }
        public Builder email(String email) { this.email = email; return this; }
        public Builder trainingId(String trainingId) { this.trainingId = trainingId; return this; }
        public Builder course(String course) { this.course = course; return this; }
        public Builder courseType(String courseType) { this.courseType = courseType; return this; }
        public Builder accessiblePortals(List<String> accessiblePortals) { this.accessiblePortals = accessiblePortals; return this; }
        public Builder batch(String batch) { this.batch = batch; return this; }
        public Builder status(String status) { this.status = status; return this; }
        public Builder ipAddress(String ipAddress) { this.ipAddress = ipAddress; return this; }
        public Builder phone(String phone) { this.phone = phone; return this; }
        public Builder address(String address) { this.address = address; return this; }
        public Builder pincode(String pincode) { this.pincode = pincode; return this; }
        public Builder city(String city) { this.city = city; return this; }
        public Builder state(String state) { this.state = state; return this; }
        public Builder avatarInitials(String avatarInitials) { this.avatarInitials = avatarInitials; return this; }
        public Builder paymentVerified(Boolean paymentVerified) { this.paymentVerified = paymentVerified; return this; }
        public Builder amountPaid(Double amountPaid) { this.amountPaid = amountPaid; return this; }
        public Builder portalAccessEnabled(Boolean portalAccessEnabled) { this.portalAccessEnabled = portalAccessEnabled; return this; }
        public Builder updatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; return this; }

        public StudentProfile build() {
            List<String> portals = accessiblePortals != null ? accessiblePortals : computeAccessiblePortals(courseType);
            return new StudentProfile(id, name, email, trainingId, course, courseType, portals, batch, status,
                    ipAddress, phone, address, pincode, city, state, avatarInitials,
                    paymentVerified, amountPaid, portalAccessEnabled, updatedAt);
        }
    }

    // Getters and Setters
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getTrainingId() { return trainingId; }
    public void setTrainingId(String trainingId) { this.trainingId = trainingId; }

    public String getCourse() { return course; }
    public void setCourse(String course) { this.course = course; }

    public String getCourseType() { return courseType; }
    public void setCourseType(String courseType) {
        this.courseType = courseType;
        if (this.accessiblePortals == null || this.accessiblePortals.isEmpty()) {
            this.accessiblePortals = computeAccessiblePortals(courseType);
        }
    }

    public List<String> getAccessiblePortals() { return accessiblePortals; }
    public void setAccessiblePortals(List<String> accessiblePortals) { this.accessiblePortals = accessiblePortals; }

    public String getBatch() { return batch; }
    public void setBatch(String batch) { this.batch = batch; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getIpAddress() { return ipAddress; }
    public void setIpAddress(String ipAddress) { this.ipAddress = ipAddress; }

    public List<IpHistoryRecord> getIpHistory() {
        if (ipHistory == null) {
            ipHistory = new ArrayList<>();
        }
        return ipHistory;
    }

    public void setIpHistory(List<IpHistoryRecord> ipHistory) {
        this.ipHistory = ipHistory;
    }

    public void recordIpChange(String newIp, String source) {
        if (newIp == null || newIp.isBlank()) return;
        this.ipAddress = newIp;
        if (this.ipHistory == null) {
            this.ipHistory = new ArrayList<>();
        }
        this.ipHistory.add(new IpHistoryRecord(newIp, LocalDateTime.now(), source));
    }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getPincode() { return pincode; }
    public void setPincode(String pincode) { this.pincode = pincode; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public String getState() { return state; }
    public void setState(String state) { this.state = state; }

    public String getAvatarInitials() { return avatarInitials; }
    public void setAvatarInitials(String avatarInitials) { this.avatarInitials = avatarInitials; }

    public Boolean getPaymentVerified() { return paymentVerified != null ? paymentVerified : false; }
    public void setPaymentVerified(Boolean paymentVerified) { this.paymentVerified = paymentVerified; }

    public Double getAmountPaid() { return amountPaid != null ? amountPaid : 0.0; }
    public void setAmountPaid(Double amountPaid) { this.amountPaid = amountPaid; }

    public Boolean getPortalAccessEnabled() {
        return portalAccessEnabled != null ? portalAccessEnabled : "Active".equalsIgnoreCase(status);
    }
    public void setPortalAccessEnabled(Boolean portalAccessEnabled) { this.portalAccessEnabled = portalAccessEnabled; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
