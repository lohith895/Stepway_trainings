package com.example.backend.dto;

public class RegistrationRequest {
    private String name;
    private String email;
    private String phone;
    private String address;
    private String pincode;
    private String city;
    private String state;
    private String ipAddress;
    private String password;
    private String confirmPassword;
    private String courseType = "All three courses"; // "All three courses", "GST", "Income Tax", "E-way bill"

    public RegistrationRequest() {
    }

    public RegistrationRequest(String name, String email, String phone, String address, String pincode,
                           String city, String state, String ipAddress, String password, String confirmPassword,
                           String courseType) {
        this.name = name;
        this.email = email;
        this.phone = phone;
        this.address = address;
        this.pincode = pincode;
        this.city = city;
        this.state = state;
        this.ipAddress = ipAddress;
        this.password = password;
        this.confirmPassword = confirmPassword;
        this.courseType = (courseType != null && !courseType.isBlank()) ? courseType : "All three courses";
    }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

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

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public String getConfirmPassword() { return confirmPassword; }
    public void setConfirmPassword(String confirmPassword) { this.confirmPassword = confirmPassword; }

    public String getCourseType() { return courseType; }
    public void setCourseType(String courseType) { this.courseType = courseType; }
}
