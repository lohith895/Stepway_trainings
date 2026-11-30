package com.example.backend.dto;

import java.util.List;

public class LoginResponse {
    private boolean success;
    private String message;
    private String token;
    private String name;
    private String email;
    private String role;
    private String status;
    private String trainingId;
    private String applicationNumber;
    private String courseType;
    private List<String> accessiblePortals;
    private String ipAddress;
    private Boolean portalAccessEnabled = false;
    private Boolean paymentVerified = false;

    public LoginResponse() {
    }

    public LoginResponse(boolean success, String message, String token, String name, String email,
                         String role, String status, String trainingId, String courseType,
                         List<String> accessiblePortals) {
        this(success, message, token, name, email, role, status, trainingId, courseType, accessiblePortals, null, false, false);
    }

    public LoginResponse(boolean success, String message, String token, String name, String email,
                         String role, String status, String trainingId, String courseType,
                         List<String> accessiblePortals, String ipAddress) {
        this(success, message, token, name, email, role, status, trainingId, courseType, accessiblePortals, ipAddress, false, false);
    }

    public LoginResponse(boolean success, String message, String token, String name, String email,
                         String role, String status, String trainingId, String courseType,
                         List<String> accessiblePortals, String ipAddress,
                         Boolean portalAccessEnabled, Boolean paymentVerified) {
        this.success = success;
        this.message = message;
        this.token = token;
        this.name = name;
        this.email = email;
        this.role = role;
        this.status = status;
        this.trainingId = trainingId;
        this.courseType = courseType;
        this.accessiblePortals = accessiblePortals;
        this.ipAddress = ipAddress;
        this.portalAccessEnabled = portalAccessEnabled != null ? portalAccessEnabled : false;
        this.paymentVerified = paymentVerified != null ? paymentVerified : false;
    }

    public static Builder builder() {
        return new Builder();
    }

    public static class Builder {
        private boolean success;
        private String message;
        private String token;
        private String name;
        private String email;
        private String role;
        private String status;
        private String trainingId;
        private String applicationNumber;
        private String courseType;
        private List<String> accessiblePortals;
        private String ipAddress;
        private Boolean portalAccessEnabled = false;
        private Boolean paymentVerified = false;

        public Builder success(boolean success) { this.success = success; return this; }
        public Builder message(String message) { this.message = message; return this; }
        public Builder token(String token) { this.token = token; return this; }
        public Builder name(String name) { this.name = name; return this; }
        public Builder email(String email) { this.email = email; return this; }
        public Builder role(String role) { this.role = role; return this; }
        public Builder status(String status) { this.status = status; return this; }
        public Builder trainingId(String trainingId) { this.trainingId = trainingId; return this; }
        public Builder applicationNumber(String applicationNumber) { this.applicationNumber = applicationNumber; return this; }
        public Builder courseType(String courseType) { this.courseType = courseType; return this; }
        public Builder accessiblePortals(List<String> accessiblePortals) { this.accessiblePortals = accessiblePortals; return this; }
        public Builder ipAddress(String ipAddress) { this.ipAddress = ipAddress; return this; }
        public Builder portalAccessEnabled(Boolean portalAccessEnabled) { this.portalAccessEnabled = portalAccessEnabled; return this; }
        public Builder paymentVerified(Boolean paymentVerified) { this.paymentVerified = paymentVerified; return this; }

        public LoginResponse build() {
            LoginResponse resp = new LoginResponse(success, message, token, name, email, role, status, trainingId, courseType, accessiblePortals, ipAddress, portalAccessEnabled, paymentVerified);
            resp.setApplicationNumber(applicationNumber);
            return resp;
        }
    }

    public boolean isSuccess() { return success; }
    public void setSuccess(boolean success) { this.success = success; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getTrainingId() { return trainingId; }
    public void setTrainingId(String trainingId) { this.trainingId = trainingId; }

    public String getApplicationNumber() { return applicationNumber; }
    public void setApplicationNumber(String applicationNumber) { this.applicationNumber = applicationNumber; }

    public String getCourseType() { return courseType; }
    public void setCourseType(String courseType) { this.courseType = courseType; }

    public List<String> getAccessiblePortals() { return accessiblePortals; }
    public void setAccessiblePortals(List<String> accessiblePortals) { this.accessiblePortals = accessiblePortals; }

    public String getIpAddress() { return ipAddress; }
    public void setIpAddress(String ipAddress) { this.ipAddress = ipAddress; }

    public Boolean getPortalAccessEnabled() { return portalAccessEnabled; }
    public void setPortalAccessEnabled(Boolean portalAccessEnabled) { this.portalAccessEnabled = portalAccessEnabled; }

    public Boolean getPaymentVerified() { return paymentVerified; }
    public void setPaymentVerified(Boolean paymentVerified) { this.paymentVerified = paymentVerified; }
}
