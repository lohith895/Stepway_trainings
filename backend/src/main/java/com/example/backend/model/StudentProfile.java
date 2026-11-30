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
        this.portalAccessEnabled = portalAccessEnabled != null ? portalAccessEnabled : false;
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

        public StudentProfile build() {
            StudentProfile profile = new StudentProfile(id, name, email, trainingId, course, courseType,
                    accessiblePortals, batch, status, ipAddress, phone, address, pincode, city, state,
                    avatarInitials, paymentVerified, amountPaid, portalAccessEnabled, updatedAt);
            profile.setFormNo(formNo);
            profile.setRegistrationDate(registrationDate);
            profile.setParentName(parentName);
            profile.setParentPhone(parentPhone);
            profile.setDob(dob);
            profile.setNationality(nationality);
            profile.setQualification(qualification);
            profile.setGender(gender);
            profile.setAadhaarNo(aadhaarNo);
            profile.setMaritalStatus(maritalStatus);
            profile.setTimeSlot(timeSlot);
            profile.setBatchType(batchType);
            profile.setApplicationNumber(applicationNumber);
            profile.setStudentSignature(studentSignature);
            profile.setTermsAccepted(termsAccepted);
            return profile;
        }
    }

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
        return portalAccessEnabled != null ? portalAccessEnabled : false;
    }
    public void setPortalAccessEnabled(Boolean portalAccessEnabled) { this.portalAccessEnabled = portalAccessEnabled; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }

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
