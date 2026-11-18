package com.example.backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "users")
public class User {

    @Id
    private String id;
    private String name;
    private String email;
    private String password;
    private String role; // "ADMIN", "STUDENT"
    private String phone;
    private String address;
    private String pincode;
    private String city;
    private String state;
    private String ipAddress;
    private List<IpHistoryRecord> ipHistory = new ArrayList<>();
    private String courseType = "All three courses"; // "All three courses", "GST", "Income Tax", "E-way bill"
    private List<String> accessiblePortals = new ArrayList<>(List.of("gst", "incometax", "ewaybill"));
    private String status; // "PENDING_APPROVAL", "APPROVED", "ACCESS_DISABLED", "REJECTED"
    private boolean isApproved;
    private Boolean paymentVerified = false;
    private Double amountPaid = 0.0;
    private Boolean portalAccessEnabled = false;
    private String pendingApprovalPassword;
    private String passwordResetCode;
    private LocalDateTime passwordResetExpiresAt;
    private String activeSessionToken;
    private LocalDateTime createdAt;

    public User() {
    }

    public User(String id, String name, String email, String password, String role,
                String phone, String address, String pincode, String city, String state,
                String ipAddress, String courseType, List<String> accessiblePortals,
                String status, boolean isApproved, Boolean paymentVerified, Double amountPaid,
                Boolean portalAccessEnabled, LocalDateTime createdAt) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.password = password;
        this.role = role;
        this.phone = phone;
        this.address = address;
        this.pincode = pincode;
        this.city = city;
        this.state = state;
        this.ipAddress = ipAddress;
        this.courseType = (courseType != null && !courseType.isBlank()) ? courseType : "All three courses";
        this.accessiblePortals = (accessiblePortals != null && !accessiblePortals.isEmpty())
                ? accessiblePortals : StudentProfile.computeAccessiblePortals(this.courseType);
        this.status = status;
        this.isApproved = isApproved;
        this.paymentVerified = paymentVerified != null ? paymentVerified : false;
        this.amountPaid = amountPaid != null ? amountPaid : 0.0;
        this.portalAccessEnabled = portalAccessEnabled != null ? portalAccessEnabled : isApproved;
        this.createdAt = createdAt;
    }

    public static Builder builder() {
        return new Builder();
    }

    public static class Builder {
        private String id;
        private String name;
        private String email;
        private String password;
        private String role = "STUDENT";
        private String phone;
        private String address;
        private String pincode;
        private String city;
        private String state;
        private String ipAddress;
        private String courseType = "All three courses";
        private List<String> accessiblePortals;
        private String status = "PENDING_APPROVAL";
        private boolean isApproved = false;
        private Boolean paymentVerified = false;
        private Double amountPaid = 0.0;
        private Boolean portalAccessEnabled = false;
        private LocalDateTime createdAt;

        public Builder id(String id) { this.id = id; return this; }
        public Builder name(String name) { this.name = name; return this; }
        public Builder email(String email) { this.email = email; return this; }
        public Builder password(String password) { this.password = password; return this; }
        public Builder role(String role) { this.role = role; return this; }
        public Builder phone(String phone) { this.phone = phone; return this; }
        public Builder address(String address) { this.address = address; return this; }
        public Builder pincode(String pincode) { this.pincode = pincode; return this; }
        public Builder city(String city) { this.city = city; return this; }
        public Builder state(String state) { this.state = state; return this; }
        public Builder ipAddress(String ipAddress) { this.ipAddress = ipAddress; return this; }
        public Builder courseType(String courseType) { this.courseType = courseType; return this; }
        public Builder accessiblePortals(List<String> accessiblePortals) { this.accessiblePortals = accessiblePortals; return this; }
        public Builder status(String status) { this.status = status; return this; }
        public Builder isApproved(boolean isApproved) { this.isApproved = isApproved; return this; }
        public Builder paymentVerified(Boolean paymentVerified) { this.paymentVerified = paymentVerified; return this; }
        public Builder amountPaid(Double amountPaid) { this.amountPaid = amountPaid; return this; }
        public Builder portalAccessEnabled(Boolean portalAccessEnabled) { this.portalAccessEnabled = portalAccessEnabled; return this; }
        public Builder createdAt(LocalDateTime createdAt) { this.createdAt = createdAt; return this; }

        public User build() {
            List<String> portals = accessiblePortals != null ? accessiblePortals : StudentProfile.computeAccessiblePortals(courseType);
            return new User(id, name, email, password, role, phone, address, pincode, city, state,
                    ipAddress, courseType, portals, status, isApproved, paymentVerified, amountPaid,
                    portalAccessEnabled, createdAt);
        }
    }

    // Getters and Setters
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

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

    public String getCourseType() { return courseType; }
    public void setCourseType(String courseType) {
        this.courseType = courseType;
        if (this.accessiblePortals == null || this.accessiblePortals.isEmpty()) {
            this.accessiblePortals = StudentProfile.computeAccessiblePortals(courseType);
        }
    }

    public List<String> getAccessiblePortals() { return accessiblePortals; }
    public void setAccessiblePortals(List<String> accessiblePortals) { this.accessiblePortals = accessiblePortals; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public boolean isApproved() { return isApproved; }
    public void setApproved(boolean approved) { isApproved = approved; }

    public Boolean getPaymentVerified() { return paymentVerified != null ? paymentVerified : false; }
    public void setPaymentVerified(Boolean paymentVerified) { this.paymentVerified = paymentVerified; }

    public Double getAmountPaid() { return amountPaid != null ? amountPaid : 0.0; }
    public void setAmountPaid(Double amountPaid) { this.amountPaid = amountPaid; }

    public Boolean getPortalAccessEnabled() {
        return portalAccessEnabled != null ? portalAccessEnabled : isApproved;
    }
    public void setPortalAccessEnabled(Boolean portalAccessEnabled) { this.portalAccessEnabled = portalAccessEnabled; }

    public String getPendingApprovalPassword() { return pendingApprovalPassword; }
    public void setPendingApprovalPassword(String pendingApprovalPassword) {
        this.pendingApprovalPassword = pendingApprovalPassword;
    }

    public String getPasswordResetCode() { return passwordResetCode; }
    public void setPasswordResetCode(String passwordResetCode) { this.passwordResetCode = passwordResetCode; }

    public LocalDateTime getPasswordResetExpiresAt() { return passwordResetExpiresAt; }
    public void setPasswordResetExpiresAt(LocalDateTime passwordResetExpiresAt) {
        this.passwordResetExpiresAt = passwordResetExpiresAt;
    }

    public String getActiveSessionToken() { return activeSessionToken; }
    public void setActiveSessionToken(String activeSessionToken) { this.activeSessionToken = activeSessionToken; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
