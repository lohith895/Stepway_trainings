package com.example.backend.controller;

import com.example.backend.dto.ForgotPasswordRequest;
import com.example.backend.dto.LoginRequest;
import com.example.backend.dto.LoginResponse;
import com.example.backend.dto.RegistrationRequest;
import com.example.backend.dto.ResetPasswordRequest;
import com.example.backend.model.StudentProfile;
import com.example.backend.model.User;
import com.example.backend.repository.StudentProfileRepository;
import com.example.backend.repository.UserRepository;
import com.example.backend.service.EmailService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@RestController
@RequestMapping("/api/auth")
@Slf4j
public class AuthenticationController {

    private final UserRepository userRepository;
    private final StudentProfileRepository profileRepository;
    private final EmailService emailService;
    private static final BCryptPasswordEncoder PASSWORD_ENCODER = new BCryptPasswordEncoder();

    // In-memory token store for demonstration password reset codes
    private final Map<String, String> resetTokens = new ConcurrentHashMap<>();

    public AuthenticationController(UserRepository userRepository,
            StudentProfileRepository profileRepository,
            EmailService emailService) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.emailService = emailService;
    }

    @GetMapping("/client-ip")
    public ResponseEntity<Map<String, Object>> getClientIp(HttpServletRequest httpRequest) {
        String ip = extractClientIp(httpRequest);
        boolean isLoopback = isLoopbackOrEmpty(ip);
        return ResponseEntity.ok(Map.of(
                "ip", ip,
                "isLoopback", isLoopback));
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@RequestBody LoginRequest request, HttpServletRequest httpRequest) {
        log.info("Login attempt for email: {}", request.getEmail());

        if (request.getEmail() == null || request.getPassword() == null) {
            return ResponseEntity.badRequest().body(LoginResponse.builder()
                    .success(false)
                    .message("Email and password are required")
                    .build());
        }

        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(request.getEmail().trim());

        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(LoginResponse.builder()
                    .success(false)
                    .message("Invalid email or password")
                    .build());
        }

        User user = userOpt.get();

        boolean passwordMatches = request.getPassword().equals(user.getPassword()) ||
                (user.getPassword() != null && user.getPassword().startsWith("$2")
                        && PASSWORD_ENCODER.matches(request.getPassword(), user.getPassword()));

        if (!passwordMatches) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(LoginResponse.builder()
                    .success(false)
                    .message("Invalid email or password")
                    .build());
        }

        // Re-detect IP on login and update student's IP + history if network changed
        String loginIp = extractClientIp(httpRequest);
        loginIp = cleanIp(loginIp);
        if (isLoopbackOrEmpty(loginIp) && request.getIpAddress() != null && !request.getIpAddress().isBlank()) {
            loginIp = cleanIp(request.getIpAddress().trim());
        }

        Optional<StudentProfile> profOpt = profileRepository.findByEmailIgnoreCase(user.getEmail());

        if (!isLoopbackOrEmpty(loginIp)) {
            boolean changed = !loginIp.equalsIgnoreCase(user.getIpAddress());
            if (changed || user.getIpAddress() == null) {
                user.recordIpChange(loginIp, "LOGIN");
                userRepository.save(user);
                if (profOpt.isPresent()) {
                    StudentProfile prof = profOpt.get();
                    prof.recordIpChange(loginIp, "LOGIN");
                    profileRepository.save(prof);
                }
                log.info("Updated IP on login for user {}: {}", user.getEmail(), loginIp);
            }
        }

        // Check if user is allowed to login:
        // Admin always allowed.
        // Student is allowed to login once payment has been verified (user.isApproved() && user.getPaymentVerified()).
        boolean isAdmin = "ADMIN".equalsIgnoreCase(user.getRole());
        boolean isPaymentVerified = Boolean.TRUE.equals(user.getPaymentVerified());
        boolean canLogin = isAdmin || (user.isApproved() && isPaymentVerified);

        // If payment not verified and not admin, keep under review blocked
        if (!canLogin) {
            log.warn("Blocked login attempt for under-review email: {}", user.getEmail());
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(LoginResponse.builder()
                    .success(false)
                    .status("PENDING_APPROVAL")
                    .name(user.getName())
                    .email(user.getEmail())
                    .courseType(user.getCourseType())
                    .ipAddress(user.getIpAddress())
                    .portalAccessEnabled(false)
                    .paymentVerified(false)
                    .message("Your details are under review. Please contact admin for approval.")
                    .build());
        }

        String token = "stepway_" + UUID.randomUUID().toString().replace("-", "");
        user.setActiveSessionToken(token);
        userRepository.save(user);

        String courseType = user.getCourseType();
        List<String> accessiblePortals = user.getAccessiblePortals();
        String trainingId = null;

        if (profOpt.isPresent()) {
            StudentProfile prof = profOpt.get();
            trainingId = prof.getTrainingId();
            if (courseType == null || courseType.isBlank()) {
                courseType = prof.getCourseType();
            }
            if (accessiblePortals == null || accessiblePortals.isEmpty()) {
                accessiblePortals = prof.getAccessiblePortals();
            }
        }

        if (isAdmin && (courseType == null || courseType.isBlank())) {
            courseType = "All three courses";
        }
        if (accessiblePortals == null || accessiblePortals.isEmpty()) {
            accessiblePortals = StudentProfile.computeAccessiblePortals(courseType);
        }

        boolean portalAccess = isAdmin || Boolean.TRUE.equals(user.getPortalAccessEnabled());
        String effectiveStatus = "APPROVED";

        return ResponseEntity.ok(LoginResponse.builder()
                .success(true)
                .message("Login successful! Welcome back, " + user.getName())
                .token(token)
                .name(user.getName())
                .email(user.getEmail())
                .role(user.getRole())
                .status(effectiveStatus)
                .trainingId(trainingId)
                .applicationNumber(user.getApplicationNumber())
                .courseType(courseType)
                .accessiblePortals(accessiblePortals)
                .ipAddress(user.getIpAddress())
                .portalAccessEnabled(portalAccess)
                .paymentVerified(isPaymentVerified)
                .build());
    }

    @PostMapping("/register")
    public ResponseEntity<LoginResponse> register(@RequestBody RegistrationRequest request,
            HttpServletRequest httpRequest) {
        log.info("Registration attempt for email: {}", request.getEmail());

        // Detect IP on server from the incoming request (X-Forwarded-For / X-Real-IP /
        // RemoteAddr)
        String serverDetectedIp = extractClientIp(httpRequest);
        serverDetectedIp = cleanIp(serverDetectedIp);

        // Fallback only if local dev loopback (127.0.0.1) and client provided a valid
        // non-empty IP
        String finalIp = serverDetectedIp;
        if (isLoopbackOrEmpty(finalIp) && !isEmpty(request.getIpAddress())) {
            finalIp = cleanIp(request.getIpAddress().trim());
        }

        // Validate mandatory fields
        if (isEmpty(request.getName()) ||
                isEmpty(request.getEmail()) ||
                isEmpty(request.getPhone()) ||
                isEmpty(request.getAddress()) ||
                isEmpty(request.getPincode()) ||
                isEmpty(request.getCity()) ||
                isEmpty(finalIp) ||
                isEmpty(request.getPassword()) ||
                isEmpty(request.getConfirmPassword())) {
            return ResponseEntity.badRequest().body(LoginResponse.builder()
                    .success(false)
                    .message(
                            "All mandatory admission fields must be provided: Full Name, Email, Mobile number, Address, Pincode, City, IP address, Password, Confirm password.")
                    .build());
        }

        if (!Boolean.TRUE.equals(request.getTermsAccepted())) {
            return ResponseEntity.badRequest().body(LoginResponse.builder()
                    .success(false)
                    .message("You must agree to the Terms & Conditions to submit your admission form.")
                    .build());
        }

        if (!request.getPassword().equals(request.getConfirmPassword())) {
            return ResponseEntity.badRequest().body(LoginResponse.builder()
                    .success(false)
                    .message("Password and Confirm Password do not match.")
                    .build());
        }

        if (request.getPassword().length() < 6) {
            return ResponseEntity.badRequest().body(LoginResponse.builder()
                    .success(false)
                    .message("Password must be at least 6 characters.")
                    .build());
        }

        String email = request.getEmail().trim().toLowerCase();

        if (userRepository.existsByEmailIgnoreCase(email)) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(LoginResponse.builder()
                    .success(false)
                    .message(
                            "An account with this email address already exists. Please sign in or use a different email.")
                    .build());
        }

        LocalDateTime now = LocalDateTime.now();

        // Student does not pick Type of Course Required during registration; Admin
        // assigns it on approval
        String courseType = "";
        List<String> accessiblePortals = List.of();

        long profileCount = profileRepository.count();
        long nextSeq = Math.max(profileCount, userRepository.count()) + 1;
        String applicationNumber = String.format("SW-APP-%d-%04d", java.time.LocalDate.now().getYear(), nextSeq);
        String formNo = !isEmpty(request.getFormNo())
                ? request.getFormNo().trim()
                : "STEP-2.0";
        String regDate = !isEmpty(request.getRegistrationDate())
                ? request.getRegistrationDate().trim()
                : java.time.LocalDate.now().format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy"));

        // 1. Create User with PENDING_APPROVAL status
        User newUser = User.builder()
                .name(request.getName().trim())
                .email(email)
                .password(PASSWORD_ENCODER.encode(request.getPassword()))
                .role("STUDENT")
                .phone(request.getPhone().trim())
                .address(request.getAddress().trim())
                .pincode(request.getPincode().trim())
                .city(request.getCity().trim())
                .state(strOr(request.getState(), ""))
                .ipAddress(finalIp)
                .courseType(courseType)
                .accessiblePortals(accessiblePortals)
                .status("PENDING_APPROVAL")
                .isApproved(false)
                .paymentVerified(false)
                .amountPaid(0.0)
                .portalAccessEnabled(false)
                .createdAt(now)
                .formNo(formNo)
                .registrationDate(regDate)
                .parentName(strOr(request.getParentName(), ""))
                .parentPhone(strOr(request.getParentPhone(), ""))
                .dob(strOr(request.getDob(), ""))
                .nationality(strOr(request.getNationality(), "Indian"))
                .qualification(strOr(request.getQualification(), ""))
                .gender(strOr(request.getGender(), "Male"))
                .aadhaarNo(strOr(request.getAadhaarNo(), ""))
                .maritalStatus(strOr(request.getMaritalStatus(), "Single"))
                .timeSlot(strOr(request.getTimeSlot(), ""))
                .batchType(strOr(request.getBatchType(), "Online"))
                .applicationNumber(applicationNumber)
                .studentSignature(strOr(request.getStudentSignature(), ""))
                .termsAccepted(Boolean.TRUE.equals(request.getTermsAccepted()))
                .build();
        newUser.setPendingApprovalPassword(request.getPassword());
        newUser.recordIpChange(finalIp, "REGISTRATION");

        userRepository.save(newUser);

        // 2. Create Student Profile with Under Review status
        String initials = extractStudentInitials(request.getName().trim());
        String trainingId = String.format("ST-2026-%03d", (int) (profileCount + 15));

        StudentProfile newProfile = StudentProfile.builder()
                .name(request.getName().trim())
                .email(email)
                .trainingId(trainingId)
                .course("Professional Accountant Training Course")
                .courseType(courseType)
                .accessiblePortals(accessiblePortals)
                .batch("2026")
                .status("Under Review")
                .paymentVerified(false)
                .amountPaid(0.0)
                .portalAccessEnabled(false)
                .ipAddress(finalIp)
                .phone(request.getPhone().trim())
                .address(request.getAddress().trim())
                .pincode(request.getPincode().trim())
                .city(request.getCity().trim())
                .state(strOr(request.getState(), ""))
                .avatarInitials(initials)
                .updatedAt(now)
                .formNo(formNo)
                .registrationDate(regDate)
                .parentName(strOr(request.getParentName(), ""))
                .parentPhone(strOr(request.getParentPhone(), ""))
                .dob(strOr(request.getDob(), ""))
                .nationality(strOr(request.getNationality(), "Indian"))
                .qualification(strOr(request.getQualification(), ""))
                .gender(strOr(request.getGender(), "Male"))
                .aadhaarNo(strOr(request.getAadhaarNo(), ""))
                .maritalStatus(strOr(request.getMaritalStatus(), "Single"))
                .timeSlot(strOr(request.getTimeSlot(), ""))
                .batchType(strOr(request.getBatchType(), "Online"))
                .applicationNumber(applicationNumber)
                .studentSignature(strOr(request.getStudentSignature(), ""))
                .termsAccepted(Boolean.TRUE.equals(request.getTermsAccepted()))
                .build();
        newProfile.recordIpChange(finalIp, "REGISTRATION");

        profileRepository.save(newProfile);

        log.info("Student registered successfully with PENDING_APPROVAL: {} (Course Type: {})", email, courseType);

        // Send registration pending-approval email asking candidate to wait for
        // approval
        emailService.sendRegistrationPendingEmail(newUser.getName(), email, trainingId);

        return ResponseEntity.status(HttpStatus.CREATED).body(LoginResponse.builder()
                .success(true)
                .status("PENDING_APPROVAL")
                .message("Your details are under review. Please contact admin for approval.")
                .name(newUser.getName())
                .email(newUser.getEmail())
                .trainingId(trainingId)
                .applicationNumber(applicationNumber)
                .courseType(courseType)
                .accessiblePortals(accessiblePortals)
                .build());
    }

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> checkApprovalStatus(@RequestParam String email) {
        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(email.trim());
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "User not found"));
        }

        User user = userOpt.get();
        boolean isAdmin = "ADMIN".equalsIgnoreCase(user.getRole());
        boolean isPaymentVerified = Boolean.TRUE.equals(user.getPaymentVerified());
        boolean isApproved = isAdmin || (user.isApproved() && isPaymentVerified);
        boolean portalAccess = isAdmin || Boolean.TRUE.equals(user.getPortalAccessEnabled());
        String courseType = user.getCourseType() != null
                ? user.getCourseType()
                : (isAdmin ? "All three courses" : "");
        List<String> accessiblePortals = user.getAccessiblePortals() != null
                ? user.getAccessiblePortals()
                : StudentProfile.computeAccessiblePortals(courseType);

        return ResponseEntity.ok(Map.of(
                "email", user.getEmail(),
                "name", user.getName(),
                "status", isApproved ? "APPROVED" : (user.getStatus() != null ? user.getStatus() : "PENDING_APPROVAL"),
                "isApproved", isApproved,
                "portalAccessEnabled", portalAccess,
                "paymentVerified", isPaymentVerified,
                "amountPaid", user.getAmountPaid() != null ? user.getAmountPaid() : 0.0,
                "courseType", courseType,
                "accessiblePortals", accessiblePortals));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, String>> forgotPassword(@RequestBody ForgotPasswordRequest request) {
        String email = request.getEmail() != null ? request.getEmail().trim().toLowerCase() : "";
        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(email);

        if (userOpt.isPresent()) {
            User user = userOpt.get();
            String resetToken = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
            resetTokens.put(email, resetToken);
            user.setPasswordResetCode(resetToken);
            user.setPasswordResetExpiresAt(LocalDateTime.now().plusMinutes(15));
            userRepository.save(user);

            String subject = "Stepway Trainings - Password Reset Code";
            String body = "Hello " + user.getName() + ",\n\n"
                    + "We received a request to reset your Stepway Trainings account password.\n"
                    + "Your 6-digit security reset code is: " + resetToken + "\n\n"
                    + "If you did not request this, please ignore this email.\n\n"
                    + "Best regards,\nStepway Trainings Team";

            EmailService.MailDispatchResult mailResult = emailService.sendSimpleEmailSync(user.getEmail(), subject,
                    body);
            if (!mailResult.sent()) {
                log.error("Password reset email failed for {}: {}", user.getEmail(), mailResult.message());
                return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of(
                        "message", mailResult.message()));
            }

            return ResponseEntity.ok(Map.of(
                    "message", "Password reset instructions and security code have been sent to " + email,
                    "resetCode", resetToken));
        } else {
            return ResponseEntity.ok(Map.of(
                    "message", "If an account exists for " + email + ", password reset instructions have been sent."));
        }
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(@RequestBody ResetPasswordRequest request) {
        String email = request.getEmail() != null ? request.getEmail().trim().toLowerCase() : "";
        String code = request.getResetCode() != null ? request.getResetCode().trim().toUpperCase() : "";
        String newPassword = request.getNewPassword();

        if (email.isEmpty() || code.isEmpty() || newPassword == null || newPassword.length() < 6) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Invalid reset parameters or password must be at least 6 characters"));
        }

        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(email);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of(
                    "message", "User not found"));
        }

        User user = userOpt.get();
        String dbCode = user.getPasswordResetCode();
        LocalDateTime dbExpiry = user.getPasswordResetExpiresAt();
        boolean dbMatches = dbCode != null && dbCode.equals(code)
                && (dbExpiry == null || dbExpiry.isAfter(LocalDateTime.now()));
        String memCode = resetTokens.get(email);
        boolean memMatches = memCode != null && memCode.equals(code);

        if (!dbMatches && !memMatches) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "message", "Invalid or expired reset code"));
        }

        user.setPassword(PASSWORD_ENCODER.encode(newPassword));
        user.setPasswordResetCode(null);
        user.setPasswordResetExpiresAt(null);
        userRepository.save(user);

        resetTokens.remove(email);

        return ResponseEntity.ok(Map.of(
                "message", "Password has been successfully updated. You can now login with your new password."));
    }

    @PostMapping("/sync-ip")
    public ResponseEntity<Map<String, Object>> syncClientIp(@RequestBody(required = false) Map<String, String> body,
            HttpServletRequest httpRequest) {
        String email = body != null ? body.get("email") : null;
        if (email == null || email.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Email is required"));
        }

        String clientIp = extractClientIp(httpRequest);
        clientIp = cleanIp(clientIp);
        String clientReported = body != null ? body.get("ipAddress") : null;
        if (isLoopbackOrEmpty(clientIp) && clientReported != null && !clientReported.trim().isEmpty()) {
            clientIp = cleanIp(clientReported.trim());
        }

        if (isEmpty(clientIp)) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Unable to detect client IP"));
        }

        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(email.trim());
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("success", false, "message", "User not found"));
        }

        User user = userOpt.get();
        boolean changed = !clientIp.equalsIgnoreCase(user.getIpAddress());
        if (changed || user.getIpAddress() == null) {
            String source = (body != null && body.containsKey("source") && !isEmpty(body.get("source")))
                    ? body.get("source")
                    : "NETWORK_CHANGE";
            user.recordIpChange(clientIp, source);
            userRepository.save(user);

            Optional<StudentProfile> profileOpt = profileRepository.findByEmailIgnoreCase(email.trim());
            if (profileOpt.isPresent()) {
                StudentProfile profile = profileOpt.get();
                profile.recordIpChange(clientIp, source);
                profileRepository.save(profile);
            }
            log.info("Client IP dynamically updated for {} to {} (source: {})", email, clientIp, source);
        }

        return ResponseEntity.ok(Map.of(
                "success", true,
                "email", user.getEmail(),
                "currentIp", user.getIpAddress(),
                "changed", changed,
                "historyCount", user.getIpHistory() != null ? user.getIpHistory().size() : 0));
    }

    @GetMapping("/verify-session")
    public ResponseEntity<Map<String, Object>> verifySession(
            @RequestParam String email,
            @RequestParam String token) {
        if (isEmpty(email) || isEmpty(token)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "valid", false,
                    "reason", "INVALID_SESSION",
                    "message", "Session expired. Please sign in again."));
        }

        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(email.trim());
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "valid", false,
                    "reason", "USER_NOT_FOUND",
                    "message", "Account not found."));
        }

        User user = userOpt.get();
        String activeToken = user.getActiveSessionToken();
        if (activeToken == null || !activeToken.equals(token)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "valid", false,
                    "reason", "SESSION_REPLACED",
                    "message", "You have been logged out because your account was signed in from another browser."));
        }

        return ResponseEntity.ok(Map.of("valid", true));
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, Object>> logout(@RequestBody(required = false) Map<String, String> body) {
        String email = body != null ? body.get("email") : null;
        if (email != null && !email.trim().isEmpty()) {
            userRepository.findByEmailIgnoreCase(email.trim()).ifPresent(user -> {
                user.setActiveSessionToken(null);
                userRepository.save(user);
            });
        }
        return ResponseEntity.ok(Map.of("success", true));
    }

    @GetMapping("/verify-portal-access")
    public ResponseEntity<Map<String, Object>> verifyPortalAccess(
            @RequestParam String email,
            @RequestParam(required = false, defaultValue = "gst") String portal,
            @RequestParam(required = false) String clientIp,
            @RequestParam(required = false) String token,
            HttpServletRequest httpRequest) {

        if (isEmpty(email)) {
            return ResponseEntity.badRequest().body(Map.of("valid", false, "message", "Student email is required"));
        }

        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(email.trim());
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "valid", false,
                    "reason", "STUDENT_NOT_FOUND",
                    "message", "Student account not found."));
        }

        User user = userOpt.get();
        if (!isEmpty(token)) {
            String activeToken = user.getActiveSessionToken();
            if (activeToken == null || !activeToken.equals(token)) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                        "valid", false,
                        "reason", "SESSION_REPLACED",
                        "message", "You have been logged out because your account was signed in from another browser."));
            }
        }
        boolean isAdmin = "ADMIN".equalsIgnoreCase(user.getRole());

        // 1. Check if approved & payment verified
        boolean isPaymentVerified = Boolean.TRUE.equals(user.getPaymentVerified());
        if (!isAdmin && (!user.isApproved() || !isPaymentVerified)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                    "valid", false,
                    "reason", "PENDING_APPROVAL",
                    "message", "Account approval and payment verification is pending. Contact admin."));
        }

        // 2. Check portal access switch (Admin controls portal access switch)
        boolean hasPortalAccess = isAdmin || Boolean.TRUE.equals(user.getPortalAccessEnabled());
        if (!hasPortalAccess) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                    "valid", false,
                    "reason", "PORTAL_NOT_ENABLED",
                    "message", "Our portal has not been enabled"));
        }

        // 3. Check accessible portal enrollment
        String portalKey = portal.trim().toLowerCase();
        List<String> accessible = user.getAccessiblePortals();
        if (accessible == null || accessible.isEmpty()) {
            accessible = StudentProfile.computeAccessiblePortals(user.getCourseType());
        }
        boolean hasPortal = isAdmin
                || accessible.stream().anyMatch(p -> p.equalsIgnoreCase(portalKey) || p.contains(portalKey));
        if (!hasPortal) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                    "valid", false,
                    "reason", "PORTAL_NOT_ENROLLED",
                    "message", "You are not enrolled for this portal under your current course type."));
        }

        // 4. Resolve client IP from incoming request or param
        String incomingIp = clientIp;
        if (isEmpty(incomingIp)) {
            incomingIp = extractClientIp(httpRequest);
        }
        incomingIp = cleanIp(incomingIp);

        // Enforce IP match for non-admin students: portal only opens if IP is fetched &
        // matches registered IP
        if (!isAdmin) {
            if (isLoopbackOrEmpty(incomingIp)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                        "valid", false,
                        "reason", "IP_NOT_DETECTED",
                        "message",
                        "Unable to detect your current network IP address. Connect to your registered IP network to access this portal."));
            }
            String registeredIp = user.getIpAddress() != null ? user.getIpAddress().trim() : "";
            if (registeredIp.isEmpty()) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                        "valid", false,
                        "reason", "IP_NOT_REGISTERED",
                        "message",
                        "No authorized IP address is registered on your account. Please update your IP in Edit Profile."));
            }
            if (!incomingIp.equalsIgnoreCase(registeredIp)) {
                log.warn("Blocked portal access for {} due to IP mismatch: current={} registered={}", email, incomingIp,
                        registeredIp);
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                        "valid", false,
                        "reason", "IP_MISMATCH",
                        "message",
                        "Access denied: Your current IP (" + incomingIp + ") does not match your registered IP ("
                                + registeredIp + "). Connect to your registered IP network to open this portal."));
            }
        }

        Map<String, Object> responseData = new HashMap<>();
        responseData.put("valid", true);
        responseData.put("email", user.getEmail() != null ? user.getEmail() : "");
        responseData.put("name", user.getName() != null ? user.getName() : "");
        responseData.put("portal", portalKey);
        responseData.put("currentIp", user.getIpAddress() != null ? user.getIpAddress() : (incomingIp != null ? incomingIp : ""));
        responseData.put("portalAccessEnabled", true);
        responseData.put("courseType", user.getCourseType() != null ? user.getCourseType() : "All three courses");

        return ResponseEntity.ok(responseData);
    }

    @GetMapping("/ip-history")
    public ResponseEntity<Map<String, Object>> getStudentIpHistory(@RequestParam String email) {
        if (isEmpty(email)) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Email is required"));
        }
        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(email.trim());
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("success", false, "message", "User not found"));
        }
        User user = userOpt.get();
        return ResponseEntity.ok(Map.of(
                "success", true,
                "email", user.getEmail(),
                "currentIp", user.getIpAddress() != null ? user.getIpAddress() : "",
                "history", user.getIpHistory() != null ? user.getIpHistory() : List.of()));
    }

    private static final List<String> IP_HEADER_CANDIDATES = List.of(
            "X-Forwarded-For",
            "CF-Connecting-IP",
            "X-Real-IP",
            "Proxy-Client-IP",
            "WL-Proxy-Client-IP",
            "HTTP_X_FORWARDED_FOR",
            "HTTP_X_FORWARDED",
            "HTTP_X_CLUSTER_CLIENT_IP",
            "HTTP_CLIENT_IP",
            "HTTP_FORWARDED_FOR",
            "HTTP_FORWARDED");

    public static String extractClientIp(HttpServletRequest request) {
        if (request == null) {
            return "127.0.0.1";
        }
        for (String header : IP_HEADER_CANDIDATES) {
            String ipList = request.getHeader(header);
            if (ipList != null && !ipList.isBlank() && !"unknown".equalsIgnoreCase(ipList.trim())) {
                String firstIp = cleanIp(ipList.split(",")[0].trim());
                if (!firstIp.isBlank() && !"unknown".equalsIgnoreCase(firstIp)) {
                    return firstIp;
                }
            }
        }
        return cleanIp(request.getRemoteAddr());
    }

    public static String cleanIp(String ip) {
        if (ip == null || ip.isBlank()) {
            return "127.0.0.1";
        }
        String cleaned = ip.trim();
        if (cleaned.startsWith("[") && cleaned.endsWith("]")) {
            cleaned = cleaned.substring(1, cleaned.length() - 1);
        }
        if (cleaned.startsWith("::ffff:")) {
            cleaned = cleaned.substring(7);
        }
        if (cleaned.equals("0:0:0:0:0:0:0:1") || cleaned.equals("::1")) {
            return "127.0.0.1";
        }
        return cleaned;
    }

    public static boolean isLoopbackOrEmpty(String ip) {
        return ip == null || ip.isBlank() || "127.0.0.1".equals(ip) || "localhost".equalsIgnoreCase(ip);
    }

    private static String strOr(String s, String def) {
        return s != null && !s.isBlank() ? s.trim() : def;
    }

    private boolean isEmpty(String s) {
        return s == null || s.trim().isEmpty();
    }

    private String extractStudentInitials(String name) {
        if (name == null || name.trim().isEmpty()) {
            return "ST";
        }
        String[] parts = name.trim().split("\\s+");
        if (parts.length == 1) {
            return parts[0].substring(0, Math.min(2, parts[0].length())).toUpperCase();
        }
        return ("" + parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
    }
}
