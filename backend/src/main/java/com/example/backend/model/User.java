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

    // Stepway Trainings Admission Form fields
    private String formNo;
    private String registrationDate;
    private String parentName;
    private String parentPhone;
    private String dob;
    private String nationality = "Indian";
    private String qualification;
    private String gender;
    private String aadhaarNo;
    private String maritalStatus;
    private String timeSlot;
    private String batchType;
    private String applicationNumber;
    private String studentSignature;
    private Boolean termsAccepted = false;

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
        this.portalAccessEnabled = portalAccessEnabled != null ? portalAccessEnabled : false;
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

        private String formNo;
        private String registrationDate;
        private String parentName;
        private String parentPhone;
        private String dob;
        private String nationality = "Indian";
        private String qualification;
        private String gender;
        private String aadhaarNo;
        private String maritalStatus;
        private String timeSlot;
        private String batchType;
        private String applicationNumber;
        private String studentSignature;
        private Boolean termsAccepted = false;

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

        public Builder formNo(String formNo) { this.formNo = formNo; return this; }
        public Builder registrationDate(String registrationDate) { this.registrationDate = registrationDate; return this; }
        public Builder parentName(String parentName) { this.parentName = parentName; return this; }
        public Builder parentPhone(String parentPhone) { this.parentPhone = parentPhone; return this; }
        public Builder dob(String dob) { this.dob = dob; return this; }
        public Builder nationality(String nationality) { this.nationality = nationality; return this; }
        public Builder qualification(String qualification) { this.qualification = qualification; return this; }
        public Builder gender(String gender) { this.gender = gender; return this; }
        public Builder aadhaarNo(String aadhaarNo) { this.aadhaarNo = aadhaarNo; return this; }
        public Builder maritalStatus(String maritalStatus) { this.maritalStatus = maritalStatus; return this; }
        public Builder timeSlot(String timeSlot) { this.timeSlot = timeSlot; return this; }
        public Builder batchType(String batchType) { this.batchType = batchType; return this; }
        public Builder applicationNumber(String applicationNumber) { this.applicationNumber = applicationNumber; return this; }
        public Builder studentSignature(String studentSignature) { this.studentSignature = studentSignature; return this; }
        public Builder termsAccepted(Boolean termsAccepted) { this.termsAccepted = termsAccepted; return this; }

        public User build() {
            List<String> portals = accessiblePortals != null ? accessiblePortals : StudentProfile.computeAccessiblePortals(courseType);
            User user = new User(id, name, email, password, role, phone, address, pincode, city, state,
                    ipAddress, courseType, portals, status, isApproved, paymentVerified, amountPaid,
                    portalAccessEnabled, createdAt);
            user.setFormNo(formNo);
            user.setRegistrationDate(registrationDate);
            user.setParentName(parentName);
            user.setParentPhone(parentPhone);
            user.setDob(dob);
            user.setNationality(nationality);
            user.setQualification(qualification);
            user.setGender(gender);
            user.setAadhaarNo(aadhaarNo);
            user.setMaritalStatus(maritalStatus);
            user.setTimeSlot(timeSlot);
            user.setBatchType(batchType);
            user.setApplicationNumber(applicationNumber);
            user.setStudentSignature(studentSignature);
            user.setTermsAccepted(termsAccepted);
            return user;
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
        return portalAccessEnabled != null ? portalAccessEnabled : false;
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

    public String getFormNo() { return formNo; }
    public void setFormNo(String formNo) { this.formNo = formNo; }

    public String getRegistrationDate() { return registrationDate; }
    public void setRegistrationDate(String registrationDate) { this.registrationDate = registrationDate; }

    public String getParentName() { return parentName; }
    public void setParentName(String parentName) { this.parentName = parentName; }

    public String getParentPhone() { return parentPhone; }
    public void setParentPhone(String parentPhone) { this.parentPhone = parentPhone; }

    public String getDob() { return dob; }
    public void setDob(String dob) { this.dob = dob; }

    public String getNationality() { return nationality != null ? nationality : "Indian"; }
    public void setNationality(String nationality) { this.nationality = nationality; }

    public String getQualification() { return qualification; }
    public void setQualification(String qualification) { this.qualification = qualification; }

    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }

    public String getAadhaarNo() { return aadhaarNo; }
    public void setAadhaarNo(String aadhaarNo) { this.aadhaarNo = aadhaarNo; }

    public String getMaritalStatus() { return maritalStatus; }
    public void setMaritalStatus(String maritalStatus) { this.maritalStatus = maritalStatus; }

    public String getTimeSlot() { return timeSlot; }
    public void setTimeSlot(String timeSlot) { this.timeSlot = timeSlot; }

    public String getBatchType() { return batchType; }
    public void setBatchType(String batchType) { this.batchType = batchType; }

    public String getApplicationNumber() { return applicationNumber; }
    public void setApplicationNumber(String applicationNumber) { this.applicationNumber = applicationNumber; }

    public String getStudentSignature() { return studentSignature; }
    public void setStudentSignature(String studentSignature) { this.studentSignature = studentSignature; }

    public Boolean getTermsAccepted() { return termsAccepted != null ? termsAccepted : false; }
    public void setTermsAccepted(Boolean termsAccepted) { this.termsAccepted = termsAccepted; }
}
