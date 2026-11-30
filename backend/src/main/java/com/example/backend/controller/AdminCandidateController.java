package com.example.backend.controller;

import com.example.backend.model.StudentProfile;
import com.example.backend.model.User;
import com.example.backend.repository.EnrollmentRepository;
import com.example.backend.repository.StudentProfileRepository;
import com.example.backend.repository.UserRepository;
import com.example.backend.repository.VerificationApplicationRepository;
import com.example.backend.service.EmailService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
@Slf4j
public class AdminCandidateController {

    private final UserRepository userRepository;
    private final StudentProfileRepository profileRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final VerificationApplicationRepository verificationApplicationRepository;
    private final EmailService emailService;

    public AdminCandidateController(UserRepository userRepository,
            StudentProfileRepository profileRepository,
            EnrollmentRepository enrollmentRepository,
            VerificationApplicationRepository verificationApplicationRepository,
            EmailService emailService) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.verificationApplicationRepository = verificationApplicationRepository;
        this.emailService = emailService;
    }

    /**
     * Returns SMTP email configuration status (without exposing credentials).
     */
    @GetMapping("/mail-status")
    public ResponseEntity<Map<String, Object>> getMailStatus() {
        return ResponseEntity.ok(emailService.getMailStatus());
    }

    /**
     * Saves SMTP credentials in MongoDB so Admin can enable acceptance emails
     * without editing files or restarting.
     */
    @PostMapping("/mail-settings")
    public ResponseEntity<Map<String, Object>> saveMailSettings(@RequestBody Map<String, Object> payload) {
        try {
            String host = strOr(payload.get("host"), "smtp.gmail.com");
            Double portNum = parseDouble(payload.get("port"));
            Integer port = portNum != null ? portNum.intValue() : 587;
            String username = strOr(payload.get("username"), "");
            String password = payload.get("password") != null ? payload.get("password").toString() : "";
            String fromAddress = strOr(payload.get("from"), username);
            String fromName = strOr(payload.get("fromName"), "Stepway Trainings");

            Map<String, Object> status = emailService.saveMailSettings(host, port, username, password, fromAddress,
                    fromName);
            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message",
                    "SMTP mail settings saved for " + status.get("username") + ". Send a test email to verify.",
                    "mailStatus", status));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", e.getMessage()));
        }
    }

    /**
     * Sends a diagnostic test email to verify SMTP delivery end-to-end.
     */
    @PostMapping("/test-mail")
    public ResponseEntity<Map<String, Object>> sendTestMail(
            @RequestBody(required = false) Map<String, String> payload) {
        String to = payload != null ? payload.get("to") : null;
        EmailService.MailDispatchResult result = emailService.sendTestEmail(to);
        return ResponseEntity.ok(Map.of(
                "success", result.sent(),
                "configured", result.configured(),
                "message", result.message()));
    }

    /**
     * Resends the acceptance email to an already-approved candidate without
     * toggling access OFF/ON.
     */
    @PostMapping("/resend-approval-email")
    public ResponseEntity<Map<String, Object>> resendApprovalEmail(@RequestBody Map<String, Object> payload) {
        String email = extractEmail(payload);
        if (email == null) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Candidate email is required"));
        }

        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(email);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of("success", false, "message", "Candidate not found"));
        }

        User user = userOpt.get();
        if (!user.isApproved() || !Boolean.TRUE.equals(user.getPortalAccessEnabled())) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", "Turn Portal Access ON before sending an acceptance email."));
        }

        Optional<StudentProfile> profileOpt = profileRepository.findByEmailIgnoreCase(email);
        String trainingId = profileOpt.isPresent() ? profileOpt.get().getTrainingId() : null;
        EmailService.MailDispatchResult result = dispatchApprovalEmail(user, trainingId);

        return ResponseEntity.ok(Map.of(
                "success", result.sent(),
                "emailSent", result.sent(),
                "mailConfigured", result.configured(),
                "message", result.message()));
    }

    /**
     * Returns all registered student candidates from MongoDB (pending, access ON,
     * access OFF),
     * sorted newest first, along with live counts computed from database records.
     */
    @GetMapping("/candidates")
    public ResponseEntity<Map<String, Object>> getAllCandidates() {
        List<User> students = userRepository.findByRoleIgnoreCaseOrderByCreatedAtDesc("STUDENT");
        List<Map<String, Object>> items = new ArrayList<>();

        long pendingCount = 0;
        long accessOnCount = 0;
        long accessOffCount = 0;

        for (User user : students) {
            Map<String, Object> item = buildCandidateMap(user);
            items.add(item);

            boolean accessOn = Boolean.TRUE.equals(item.get("portalAccessEnabled"));
            String status = String.valueOf(item.get("status"));
            if ("PENDING_APPROVAL".equalsIgnoreCase(status)) {
                pendingCount++;
            }
            if (accessOn) {
                accessOnCount++;
            } else {
                accessOffCount++;
            }
        }

        Map<String, Object> response = new HashMap<>();
        response.put("candidates", items);
        response.put("totalCount", items.size());
        response.put("pendingCount", pendingCount);
        response.put("accessOnCount", accessOnCount);
        response.put("accessOffCount", accessOffCount);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/pending-registrations")
    public ResponseEntity<List<Map<String, Object>>> getPendingRegistrations() {
        List<User> pendingUsers = userRepository.findByStatusIgnoreCase("PENDING_APPROVAL");
        List<Map<String, Object>> result = new ArrayList<>();
        for (User user : pendingUsers) {
            result.add(buildCandidateMap(user));
        }
        return ResponseEntity.ok(result);
    }

    /**
     * Updates the payment verification checkbox and amount paid for a candidate in
     * MongoDB.
     */
    @PostMapping("/update-payment")
    public ResponseEntity<Map<String, Object>> updatePayment(@RequestBody Map<String, Object> payload) {
        String email = extractEmail(payload);
        if (email == null) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Candidate email is required"));
        }

        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(email);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of("success", false, "message", "Candidate not found"));
        }

        Boolean paymentVerified = parseBoolean(payload.get("paymentVerified"), null);
        Double amountPaid = parseDouble(payload.get("amountPaid"));

        if (amountPaid != null && amountPaid < 0) {
            return ResponseEntity.badRequest()
                    .body(Map.of("success", false, "message", "Amount paid cannot be negative"));
        }

        User user = userOpt.get();
        if (paymentVerified != null) {
            user.setPaymentVerified(paymentVerified);
            if (paymentVerified) {
                user.setApproved(true);
                if ("PENDING_APPROVAL".equalsIgnoreCase(user.getStatus())) {
                    user.setStatus("APPROVED");
                }
            } else {
                user.setApproved(false);
                user.setPortalAccessEnabled(false);
                user.setStatus("PENDING_APPROVAL");
            }
        }
        if (amountPaid != null) {
            user.setAmountPaid(amountPaid);
        }
        if (payload.containsKey("courseType")) {
            String courseType = strOr(payload.get("courseType"), "");
            user.setCourseType(courseType);
            user.setAccessiblePortals(StudentProfile.computeAccessiblePortals(courseType));
        }
        userRepository.save(user);

        Optional<StudentProfile> profileOpt = profileRepository.findByEmailIgnoreCase(email);
        if (profileOpt.isPresent()) {
            StudentProfile profile = profileOpt.get();
            profile.setPaymentVerified(user.getPaymentVerified());
            profile.setAmountPaid(user.getAmountPaid());
            if (Boolean.TRUE.equals(user.getPaymentVerified())) {
                if ("Under Review".equalsIgnoreCase(profile.getStatus()) || "Pending".equalsIgnoreCase(profile.getStatus())) {
                    profile.setStatus("Active");
                }
            } else {
                profile.setStatus("Under Review");
                profile.setPortalAccessEnabled(false);
            }
            if (payload.containsKey("courseType")) {
                profile.setCourseType(user.getCourseType());
                profile.setAccessiblePortals(user.getAccessiblePortals());
            }
            profile.setUpdatedAt(LocalDateTime.now());
            profileRepository.save(profile);
        }

        log.info("Updated payment details for {}: paymentVerified={}, amountPaid={}, isApproved={}",
                email, user.getPaymentVerified(), user.getAmountPaid(), user.isApproved());

        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", Boolean.TRUE.equals(user.getPaymentVerified())
                        ? "Payment verified for " + user.getName() + ". Student is now allowed to login."
                        : "Payment verification revoked for " + user.getName() + ".",
                "candidate", buildCandidateMap(user)));
    }

    /**
     * Switches portal access ON or OFF for a candidate in MongoDB.
     * Turning access ON requires payment verification checkbox to be checked.
     */
    @PostMapping("/toggle-access")
    public ResponseEntity<Map<String, Object>> togglePortalAccess(@RequestBody Map<String, Object> payload) {
        String email = extractEmail(payload);
        if (email == null) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Candidate email is required"));
        }

        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(email);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of("success", false, "message", "Candidate not found"));
        }

        Boolean enabled = parseBoolean(payload.get("enabled"), null);
        if (enabled == null) {
            return ResponseEntity.badRequest()
                    .body(Map.of("success", false, "message", "Access switch state (enabled) is required"));
        }

        User user = userOpt.get();

        if (payload.containsKey("courseType")) {
            String courseType = strOr(payload.get("courseType"), "");
            user.setCourseType(courseType);
            user.setAccessiblePortals(StudentProfile.computeAccessiblePortals(courseType));
        }

        // Sync optional payment fields only when valid (never block turning access OFF)
        Boolean incomingPaymentVerified = parseBoolean(payload.get("paymentVerified"), null);
        Double incomingAmount = parseDouble(payload.get("amountPaid"));
        if (Boolean.TRUE.equals(enabled)) {
            if (incomingAmount != null && incomingAmount < 0) {
                return ResponseEntity.badRequest()
                        .body(Map.of("success", false, "message", "Amount paid cannot be negative"));
            }
            if (incomingPaymentVerified != null) {
                user.setPaymentVerified(incomingPaymentVerified);
            }
            if (incomingAmount != null) {
                user.setAmountPaid(incomingAmount);
            }
        } else if (incomingAmount != null && incomingAmount >= 0) {
            user.setAmountPaid(incomingAmount);
            if (incomingPaymentVerified != null) {
                user.setPaymentVerified(incomingPaymentVerified);
            }
        }

        if (enabled && (user.getCourseType() == null || user.getCourseType().isBlank())) {
            userRepository.save(user);
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", "Please select Type of Course Required before turning Portal Access ON."));
        }

        if (enabled && !Boolean.TRUE.equals(user.getPaymentVerified())) {
            userRepository.save(user);
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message",
                    "Please check the Payment Verified box and enter the paid amount before turning Portal Access ON."));
        }

        boolean wasAlreadyApproved = Boolean.TRUE.equals(user.getPortalAccessEnabled());

        user.setPortalAccessEnabled(enabled);
        if (Boolean.TRUE.equals(user.getPaymentVerified())) {
            user.setApproved(true);
            user.setStatus("APPROVED");
        }
        userRepository.save(user);

        Optional<StudentProfile> profileOpt = profileRepository.findByEmailIgnoreCase(email);
        if (profileOpt.isPresent()) {
            StudentProfile profile = profileOpt.get();
            profile.setPortalAccessEnabled(enabled);
            profile.setPaymentVerified(user.getPaymentVerified());
            profile.setAmountPaid(user.getAmountPaid());
            if (Boolean.TRUE.equals(user.getPaymentVerified())) {
                profile.setStatus("Active");
            }
            profile.setCourseType(user.getCourseType() != null ? user.getCourseType() : "");
            profile.setAccessiblePortals(user.getAccessiblePortals() != null ? user.getAccessiblePortals() : List.of());
            profile.setUpdatedAt(LocalDateTime.now());
            profileRepository.save(profile);
        }

        EmailService.MailDispatchResult mailResult = null;
        if (enabled && !wasAlreadyApproved) {
            mailResult = dispatchApprovalEmail(
                    user,
                    profileOpt.isPresent() ? profileOpt.get().getTrainingId() : null);
        }

        log.info("Portal access switched {} for {} (amountPaid={})",
                enabled ? "ON" : "OFF", email, user.getAmountPaid());

        String msg;
        if (!enabled) {
            msg = "Portal access turned OFF for " + user.getName() + " (" + email + ").";
        } else if (mailResult == null) {
            msg = "Portal access turned ON for " + user.getName() + " (" + email + ").";
        } else if (mailResult.sent()) {
            msg = "Portal access turned ON for " + user.getName() + ". Acceptance email sent to " + email + ".";
        } else {
            msg = "Portal access turned ON for " + user.getName()
                    + ", but acceptance email was NOT sent: " + mailResult.message();
        }

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("message", msg);
        response.put("candidate", buildCandidateMap(user));
        if (mailResult != null) {
            response.put("emailSent", mailResult.sent());
            response.put("mailConfigured", mailResult.configured());
            response.put("mailStatusMessage", mailResult.message());
        }

        return ResponseEntity.ok(response);
    }

    @PostMapping("/approve-registration")
    public ResponseEntity<Map<String, Object>> approveRegistration(@RequestBody Map<String, Object> payload) {
        Map<String, Object> forward = new HashMap<>(payload);
        forward.put("enabled", true);
        // Quick demo / direct approve marks payment verified if not explicitly provided
        if (!forward.containsKey("paymentVerified")) {
            forward.put("paymentVerified", true);
        }
        return togglePortalAccess(forward);
    }

    @PostMapping("/reject-registration")
    public ResponseEntity<Map<String, Object>> rejectRegistration(@RequestBody Map<String, String> payload) {
        String email = payload.get("email");
        if (email == null || email.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Email is required"));
        }

        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(email.trim());
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of("success", false, "message", "User not found"));
        }

        User user = userOpt.get();
        user.setApproved(false);
        user.setPortalAccessEnabled(false);
        user.setStatus("REJECTED");
        userRepository.save(user);

        Optional<StudentProfile> profileOpt = profileRepository.findByEmailIgnoreCase(email.trim());
        if (profileOpt.isPresent()) {
            StudentProfile profile = profileOpt.get();
            profile.setPortalAccessEnabled(false);
            profile.setStatus("Rejected");
            profile.setUpdatedAt(LocalDateTime.now());
            profileRepository.save(profile);
        }

        log.info("Admin rejected registration for user: {}", email);

        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Registration for " + user.getName() + " has been rejected.",
                "candidate", buildCandidateMap(user)));
    }

    /**
     * Deletes candidate completely from MongoDB (User, StudentProfile, enrollments, applications).
     */
    @DeleteMapping("/candidates/{emailOrId}")
    public ResponseEntity<Map<String, Object>> deleteCandidate(@PathVariable String emailOrId) {
        if (emailOrId == null || emailOrId.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Candidate ID or Email is required"));
        }

        String target = emailOrId.trim();
        Optional<User> userOpt = userRepository.findById(target);
        if (userOpt.isEmpty()) {
            userOpt = userRepository.findByEmailIgnoreCase(target);
        }

        if (userOpt.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of("success", false, "message", "Candidate not found"));
        }

        User user = userOpt.get();
        if ("ADMIN".equalsIgnoreCase(user.getRole())) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Admin accounts cannot be deleted."));
        }

        String candidateEmail = user.getEmail() != null ? user.getEmail().trim().toLowerCase() : "";
        String candidateName = user.getName() != null ? user.getName() : "Candidate";

        // Remove from users
        userRepository.delete(user);

        // Remove from student_profiles
        if (!candidateEmail.isEmpty()) {
            profileRepository.deleteByEmailIgnoreCase(candidateEmail);
            try {
                // Delete associated enrollments and verifications via typed repositories
                enrollmentRepository.deleteByStudentEmailIgnoreCase(candidateEmail);
                verificationApplicationRepository.deleteByEmailIgnoreCase(candidateEmail);
            } catch (Exception e) {
                log.warn("Secondary cleanup for {} encountered an issue: {}", candidateEmail, e.getMessage());
            }
        }

        log.info("Admin permanently deleted candidate: {} ({})", candidateName, candidateEmail);

        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Candidate " + candidateName + " (" + candidateEmail + ") was permanently deleted."
        ));
    }

    /**
     * Full candidate edit endpoint for Admin: updates all User & StudentProfile
     * fields in MongoDB.
     */
    @PutMapping("/candidates/{id}")
    public ResponseEntity<Map<String, Object>> updateCandidate(
            @PathVariable String id,
            @RequestBody Map<String, Object> payload) {
        Optional<User> userOpt = userRepository.findById(id);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of("success", false, "message", "Candidate not found"));
        }

        User user = userOpt.get();
        String oldEmail = user.getEmail();

        String name = strOr(payload.get("name"), user.getName());
        String newEmail = strOr(payload.get("email"), oldEmail).toLowerCase();
        String phone = strOr(payload.get("phone"), user.getPhone());
        String address = strOr(payload.get("address"), user.getAddress());
        String city = strOr(payload.get("city"), user.getCity());
        String state = strOr(payload.get("state"), user.getState());
        String pincode = strOr(payload.get("pincode"), user.getPincode());
        String ipAddress = strOr(payload.get("ipAddress"), user.getIpAddress());
        String courseType = payload.containsKey("courseType")
                ? strOr(payload.get("courseType"), "")
                : (user.getCourseType() != null ? user.getCourseType() : "");
        String course = strOr(payload.get("course"), "Professional Accountant Training Course");
        String batch = strOr(payload.get("batch"), "2026");
        String trainingId = strOr(payload.get("trainingId"), null);

        if (name.isEmpty() || newEmail.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Name and Email are required"));
        }

        if (!newEmail.equalsIgnoreCase(oldEmail) && userRepository.existsByEmailIgnoreCase(newEmail)) {
            return ResponseEntity.status(409)
                    .body(Map.of("success", false, "message", "Another account already uses " + newEmail));
        }

        Boolean paymentVerified = parseBoolean(payload.get("paymentVerified"), user.getPaymentVerified());
        Double amountPaid = payload.containsKey("amountPaid") ? parseDouble(payload.get("amountPaid"))
                : user.getAmountPaid();
        if (amountPaid == null || amountPaid < 0) {
            return ResponseEntity.badRequest()
                    .body(Map.of("success", false, "message", "Enter a valid non-negative amount paid"));
        }

        Boolean accessEnabled = parseBoolean(payload.get("portalAccessEnabled"), user.getPortalAccessEnabled());
        if (Boolean.TRUE.equals(accessEnabled) && !Boolean.TRUE.equals(paymentVerified)) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", "Please check Payment Verified before turning Portal Access ON."));
        }
        if (Boolean.TRUE.equals(accessEnabled) && courseType.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", "Please select Type of Course Required before turning Portal Access ON."));
        }

        boolean wasApprovedBefore = Boolean.TRUE.equals(user.getPortalAccessEnabled());
        List<String> portals = StudentProfile.computeAccessiblePortals(courseType);

        user.setName(name);
        user.setEmail(newEmail);
        user.setPhone(phone);
        user.setAddress(address);
        user.setCity(city);
        user.setState(state);
        user.setPincode(pincode);
        user.setIpAddress(ipAddress);
        user.setCourseType(courseType);
        user.setAccessiblePortals(portals);
        user.setPaymentVerified(paymentVerified);
        user.setAmountPaid(amountPaid);
        user.setPortalAccessEnabled(accessEnabled);
        if (Boolean.TRUE.equals(paymentVerified)) {
            user.setApproved(true);
            if ("PENDING_APPROVAL".equalsIgnoreCase(user.getStatus())) {
                user.setStatus("APPROVED");
            }
        } else {
            user.setApproved(false);
            user.setPortalAccessEnabled(false);
            user.setStatus("PENDING_APPROVAL");
        }

        if (payload.containsKey("parentName")) user.setParentName(strOr(payload.get("parentName"), user.getParentName()));
        if (payload.containsKey("parentPhone")) user.setParentPhone(strOr(payload.get("parentPhone"), user.getParentPhone()));
        if (payload.containsKey("dob")) user.setDob(strOr(payload.get("dob"), user.getDob()));
        if (payload.containsKey("nationality")) user.setNationality(strOr(payload.get("nationality"), user.getNationality()));
        if (payload.containsKey("qualification")) user.setQualification(strOr(payload.get("qualification"), user.getQualification()));
        if (payload.containsKey("gender")) user.setGender(strOr(payload.get("gender"), user.getGender()));
        if (payload.containsKey("aadhaarNo")) user.setAadhaarNo(strOr(payload.get("aadhaarNo"), user.getAadhaarNo()));
        if (payload.containsKey("maritalStatus")) user.setMaritalStatus(strOr(payload.get("maritalStatus"), user.getMaritalStatus()));
        if (payload.containsKey("timeSlot")) user.setTimeSlot(strOr(payload.get("timeSlot"), user.getTimeSlot()));
        if (payload.containsKey("batchType")) user.setBatchType(strOr(payload.get("batchType"), user.getBatchType()));
        if (payload.containsKey("formNo")) user.setFormNo(strOr(payload.get("formNo"), user.getFormNo()));
        if (payload.containsKey("registrationDate")) user.setRegistrationDate(strOr(payload.get("registrationDate"), user.getRegistrationDate()));
        if (payload.containsKey("studentSignature")) user.setStudentSignature(strOr(payload.get("studentSignature"), user.getStudentSignature()));

        userRepository.save(user);

        Optional<StudentProfile> profileOpt = profileRepository.findByEmailIgnoreCase(oldEmail);
        StudentProfile profile = profileOpt.orElseGet(StudentProfile::new);
        profile.setName(name);
        profile.setEmail(newEmail);
        profile.setPhone(phone);
        profile.setAddress(address);
        profile.setCity(city);
        profile.setState(state);
        profile.setPincode(pincode);
        profile.setIpAddress(ipAddress);
        profile.setCourse(course);
        profile.setCourseType(courseType);
        profile.setAccessiblePortals(portals);
        profile.setBatch(batch);
        profile.setAvatarInitials(computeInitials(name));
        if (trainingId != null && !trainingId.isEmpty()) {
            profile.setTrainingId(trainingId);
        } else if (profile.getTrainingId() == null || profile.getTrainingId().isEmpty()) {
            profile.setTrainingId(String.format("ST-2026-%03d", (int) (profileRepository.count() + 15)));
        }
        profile.setPaymentVerified(paymentVerified);
        profile.setAmountPaid(amountPaid);
        profile.setPortalAccessEnabled(accessEnabled);
        profile.setStatus(Boolean.TRUE.equals(paymentVerified)
                ? "Active"
                : "Under Review");
        profile.setParentName(user.getParentName());
        profile.setBatchType(user.getBatchType());
        profile.setParentPhone(user.getParentPhone());
        profile.setDob(user.getDob());
        profile.setNationality(user.getNationality());
        profile.setQualification(user.getQualification());
        profile.setGender(user.getGender());
        profile.setAadhaarNo(user.getAadhaarNo());
        profile.setMaritalStatus(user.getMaritalStatus());
        profile.setTimeSlot(user.getTimeSlot());
        profile.setFormNo(user.getFormNo());
        profile.setRegistrationDate(user.getRegistrationDate());
        profile.setStudentSignature(user.getStudentSignature());
        profile.setUpdatedAt(LocalDateTime.now());
        profileRepository.save(profile);

        EmailService.MailDispatchResult mailResult = null;
        if (Boolean.TRUE.equals(accessEnabled) && !wasApprovedBefore) {
            mailResult = dispatchApprovalEmail(user, profile.getTrainingId());
        }

        log.info("Admin updated complete details for candidate {} ({})", name, newEmail);

        String message = "Updated complete student details for " + name + ".";
        if (mailResult != null) {
            message += mailResult.sent()
                    ? " Acceptance email sent to " + newEmail + "."
                    : " Note: Acceptance email was NOT sent: " + mailResult.message();
        }

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("message", message);
        response.put("candidate", buildCandidateMap(user));
        if (mailResult != null) {
            response.put("emailSent", mailResult.sent());
            response.put("mailConfigured", mailResult.configured());
            response.put("mailStatusMessage", mailResult.message());
        }

        return ResponseEntity.ok(response);
    }

    private Map<String, Object> buildCandidateMap(User user) {
        Map<String, Object> item = new HashMap<>();
        item.put("id", user.getId());
        item.put("name", user.getName());
        item.put("email", user.getEmail());
        item.put("phone", user.getPhone());
        item.put("address", user.getAddress());
        item.put("pincode", user.getPincode());
        item.put("city", user.getCity());
        item.put("state", user.getState());
        item.put("ipAddress", user.getIpAddress());
        item.put("status", user.getStatus() != null ? user.getStatus() : "PENDING_APPROVAL");
        item.put("courseType", user.getCourseType() != null ? user.getCourseType() : "All three courses");
        item.put("accessiblePortals", user.getAccessiblePortals() != null
                ? user.getAccessiblePortals()
                : StudentProfile.computeAccessiblePortals(user.getCourseType()));
        item.put("paymentVerified", Boolean.TRUE.equals(user.getPaymentVerified()));
        item.put("amountPaid", user.getAmountPaid() != null ? user.getAmountPaid() : 0.0);
        item.put("portalAccessEnabled", Boolean.TRUE.equals(user.getPortalAccessEnabled()));
        item.put("createdAt", user.getCreatedAt());

        // Stepway Trainings Admission Form fields
        item.put("formNo", user.getFormNo());
        item.put("registrationDate", user.getRegistrationDate());
        item.put("parentName", user.getParentName());
        item.put("parentPhone", user.getParentPhone());
        item.put("dob", user.getDob());
        item.put("nationality", user.getNationality());
        item.put("qualification", user.getQualification());
        item.put("gender", user.getGender());
        item.put("aadhaarNo", user.getAadhaarNo());
        item.put("maritalStatus", user.getMaritalStatus());
        item.put("timeSlot", user.getTimeSlot());
        item.put("batchType", user.getBatchType());
        item.put("applicationNumber", user.getApplicationNumber());
        item.put("studentSignature", user.getStudentSignature());
        item.put("termsAccepted", Boolean.TRUE.equals(user.getTermsAccepted()));

        profileRepository.findByEmailIgnoreCase(user.getEmail()).ifPresent(profile -> {
            item.put("trainingId", profile.getTrainingId());
            item.put("course", profile.getCourse());
            item.put("batch", profile.getBatch());
            item.put("avatarInitials", profile.getAvatarInitials());
            item.put("updatedAt", profile.getUpdatedAt());
            if (profile.getCourseType() != null && !profile.getCourseType().isBlank()) {
                item.put("courseType", profile.getCourseType());
            }
            if (item.get("formNo") == null) item.put("formNo", profile.getFormNo());
            if (item.get("registrationDate") == null) item.put("registrationDate", profile.getRegistrationDate());
            if (item.get("parentName") == null) item.put("parentName", profile.getParentName());
            if (item.get("parentPhone") == null) item.put("parentPhone", profile.getParentPhone());
            if (item.get("dob") == null) item.put("dob", profile.getDob());
            if (item.get("nationality") == null) item.put("nationality", profile.getNationality());
            if (item.get("qualification") == null) item.put("qualification", profile.getQualification());
            if (item.get("gender") == null) item.put("gender", profile.getGender());
            if (item.get("aadhaarNo") == null) item.put("aadhaarNo", profile.getAadhaarNo());
            if (item.get("maritalStatus") == null) item.put("maritalStatus", profile.getMaritalStatus());
            if (item.get("timeSlot") == null) item.put("timeSlot", profile.getTimeSlot());
            if (item.get("batchType") == null) item.put("batchType", profile.getBatchType());
            if (item.get("applicationNumber") == null) item.put("applicationNumber", profile.getApplicationNumber());
            if (item.get("studentSignature") == null) item.put("studentSignature", profile.getStudentSignature());
        });

        return item;
    }

    private EmailService.MailDispatchResult dispatchApprovalEmail(User user, String trainingId) {
        EmailService.MailDispatchResult result = emailService.sendRegistrationApprovedEmail(
                user.getName(),
                user.getEmail(),
                trainingId,
                user.getCourseType(),
                user.getAccessiblePortals(),
                user.getPendingApprovalPassword(),
                user.getAmountPaid());
        if (result.sent() && user.getPendingApprovalPassword() != null) {
            user.setPendingApprovalPassword(null);
            userRepository.save(user);
        }
        return result;
    }

    private String strOr(Object raw, String fallback) {
        if (raw == null)
            return fallback != null ? fallback : "";
        return raw.toString().trim();
    }

    private String computeInitials(String name) {
        if (name == null || name.isBlank())
            return "ST";
        String[] parts = name.trim().split("\\s+");
        if (parts.length == 1) {
            return parts[0].substring(0, Math.min(2, parts[0].length())).toUpperCase();
        }
        return ("" + parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
    }

    private String extractEmail(Map<String, Object> payload) {
        Object raw = payload.get("email");
        if (raw == null)
            return null;
        String trimmed = raw.toString().trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private Boolean parseBoolean(Object val, Boolean fallback) {
        if (val == null)
            return fallback;
        if (val instanceof Boolean b)
            return b;
        String s = val.toString().trim().toLowerCase();
        if ("true".equals(s))
            return true;
        if ("false".equals(s))
            return false;
        return fallback;
    }

    private Double parseDouble(Object val) {
        if (val == null)
            return null;
        String s = val.toString().trim();
        if (s.isEmpty())
            return null;
        try {
            return Double.parseDouble(s);
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
