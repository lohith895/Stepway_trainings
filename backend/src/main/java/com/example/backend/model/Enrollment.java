package com.example.backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "enrollments")
public class Enrollment {

    @Id
    private String id;
    private String studentName;
    private String studentEmail;
    private String studentPhone;
    private String trainingId;
    private String trainingTitle;
    private double amountPaid;
    private String status; // "CONFIRMED", "PENDING"
    private LocalDateTime enrolledAt;

    public Enrollment() {
    }

    public Enrollment(String id, String studentName, String studentEmail, String studentPhone, String trainingId, String trainingTitle, double amountPaid, String status, LocalDateTime enrolledAt) {
        this.id = id;
        this.studentName = studentName;
        this.studentEmail = studentEmail;
        this.studentPhone = studentPhone;
        this.trainingId = trainingId;
        this.trainingTitle = trainingTitle;
        this.amountPaid = amountPaid;
        this.status = status;
        this.enrolledAt = enrolledAt;
    }

    public static Builder builder() {
        return new Builder();
    }

    public static class Builder {
        private String id;
        private String studentName;
        private String studentEmail;
        private String studentPhone;
        private String trainingId;
        private String trainingTitle;
        private double amountPaid;
        private String status;
        private LocalDateTime enrolledAt;

        public Builder id(String id) { this.id = id; return this; }
        public Builder studentName(String studentName) { this.studentName = studentName; return this; }
        public Builder studentEmail(String studentEmail) { this.studentEmail = studentEmail; return this; }
        public Builder studentPhone(String studentPhone) { this.studentPhone = studentPhone; return this; }
        public Builder trainingId(String trainingId) { this.trainingId = trainingId; return this; }
        public Builder trainingTitle(String trainingTitle) { this.trainingTitle = trainingTitle; return this; }
        public Builder amountPaid(double amountPaid) { this.amountPaid = amountPaid; return this; }
        public Builder status(String status) { this.status = status; return this; }
        public Builder enrolledAt(LocalDateTime enrolledAt) { this.enrolledAt = enrolledAt; return this; }

        public Enrollment build() {
            return new Enrollment(id, studentName, studentEmail, studentPhone, trainingId, trainingTitle, amountPaid, status, enrolledAt);
        }
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }
    public String getStudentEmail() { return studentEmail; }
    public void setStudentEmail(String studentEmail) { this.studentEmail = studentEmail; }
    public String getStudentPhone() { return studentPhone; }
    public void setStudentPhone(String studentPhone) { this.studentPhone = studentPhone; }
    public String getTrainingId() { return trainingId; }
    public void setTrainingId(String trainingId) { this.trainingId = trainingId; }
    public String getTrainingTitle() { return trainingTitle; }
    public void setTrainingTitle(String trainingTitle) { this.trainingTitle = trainingTitle; }
    public double getAmountPaid() { return amountPaid; }
    public void setAmountPaid(double amountPaid) { this.amountPaid = amountPaid; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public LocalDateTime getEnrolledAt() { return enrolledAt; }
    public void setEnrolledAt(LocalDateTime enrolledAt) { this.enrolledAt = enrolledAt; }
}
