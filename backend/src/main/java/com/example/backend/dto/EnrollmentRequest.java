package com.example.backend.dto;

public class EnrollmentRequest {
    private String studentName;
    private String studentEmail;
    private String studentPhone;
    private String trainingId;

    public EnrollmentRequest() {
    }

    public EnrollmentRequest(String studentName, String studentEmail, String studentPhone, String trainingId) {
        this.studentName = studentName;
        this.studentEmail = studentEmail;
        this.studentPhone = studentPhone;
        this.trainingId = trainingId;
    }

    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }
    public String getStudentEmail() { return studentEmail; }
    public void setStudentEmail(String studentEmail) { this.studentEmail = studentEmail; }
    public String getStudentPhone() { return studentPhone; }
    public void setStudentPhone(String studentPhone) { this.studentPhone = studentPhone; }
    public String getTrainingId() { return trainingId; }
    public void setTrainingId(String trainingId) { this.trainingId = trainingId; }
}
