package com.example.backend.controller;

import com.example.backend.dto.ProfileUpdateRequest;
import com.example.backend.model.StudentProfile;
import com.example.backend.model.User;
import com.example.backend.repository.StudentProfileRepository;
import com.example.backend.repository.UserRepository;
import com.example.backend.service.EmailService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/profile")
@Slf4j
public class StudentProfileController {

    private final StudentProfileRepository profileRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;

    public StudentProfileController(StudentProfileRepository profileRepository,
                                    UserRepository userRepository,
                                    EmailService emailService) {
        this.profileRepository = profileRepository;
        this.userRepository = userRepository;
        this.emailService = emailService;
    }

    @GetMapping
    public ResponseEntity<StudentProfile> getProfile(@RequestParam(required = false) String email) {
        if (email != null && !email.isBlank()) {
            String trimmed = email.trim();
            Optional<User> userOpt = userRepository.findByEmailIgnoreCase(trimmed);
            Optional<StudentProfile> profileOpt = profileRepository.findByEmailIgnoreCase(trimmed);

            if (profileOpt.isPresent()) {
                StudentProfile profile = profileOpt.get();
                if (userOpt.isPresent()) {
                    User u = userOpt.get();
                    profile.setPortalAccessEnabled(u.getPortalAccessEnabled());
                    profile.setPaymentVerified(u.getPaymentVerified());
                    profile.setAmountPaid(u.getAmountPaid());
                }
                return ResponseEntity.ok(profile);
            }

            if (userOpt.isPresent() && "ADMIN".equalsIgnoreCase(userOpt.get().getRole())) {
                User admin = userOpt.get();
                return ResponseEntity.ok(StudentProfile.builder()
                        .id(admin.getId())
                        .name(admin.getName())
                        .email(admin.getEmail())
                        .trainingId("ADMIN")
                        .course("Stepway Trainings Administration")
                        .courseType("All three courses")
                        .accessiblePortals(List.of("gst", "incometax", "ewaybill"))
                        .batch("Staff")
                        .status("Active")
                        .ipAddress(admin.getIpAddress() != null ? admin.getIpAddress() : "192.168.1.24")
                        .avatarInitials("AD")
                        .paymentVerified(true)
                        .amountPaid(0.0)
                        .portalAccessEnabled(true)
                        .updatedAt(LocalDateTime.now())
                        .build());
            }

            return ResponseEntity.notFound().build();
        }

        return profileRepository.findFirstByOrderByIdAsc()
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping
    public ResponseEntity<StudentProfile> updateProfile(@RequestBody ProfileUpdateRequest request) {
        log.info("Updating profile with IP address: {}", request.getIpAddress());

        String targetEmail = request.getEmail() != null ? request.getEmail().trim() : "";
        StudentProfile profile = (targetEmail.isEmpty()
                ? profileRepository.findFirstByOrderByIdAsc()
                : profileRepository.findByEmailIgnoreCase(targetEmail))
                .orElse(null);

        if (profile == null) {
            return ResponseEntity.notFound().build();
        }

        Optional<User> accountUser = userRepository.findByEmailIgnoreCase(profile.getEmail());
        if (accountUser.isPresent()) {
            User account = accountUser.get();
            boolean isAdmin = "ADMIN".equalsIgnoreCase(account.getRole());
            if (!isAdmin && (!account.isApproved() || !Boolean.TRUE.equals(account.getPortalAccessEnabled()))) {
                return ResponseEntity.status(403).build();
            }
        }

        String oldIp = profile.getIpAddress();
        String newIp = request.getIpAddress() != null ? request.getIpAddress().trim() : oldIp;

        profile.setIpAddress(newIp);
        profile.setUpdatedAt(LocalDateTime.now());
        StudentProfile saved = profileRepository.save(profile);

        userRepository.findByEmailIgnoreCase(saved.getEmail()).ifPresent(user -> {
            user.setIpAddress(newIp);
            userRepository.save(user);
        });

        if (oldIp != null && newIp != null && !newIp.equalsIgnoreCase(oldIp)) {
            String subject = "Stepway Trainings - Authorized IP Address Updated";
            String body = "Hello " + saved.getName() + ",\n\n"
                    + "Your authorized IP address for Stepway Trainings portal has been updated:\n"
                    + "Previous IP: " + oldIp + "\n"
                    + "New Authorized IP: " + newIp + "\n\n"
                    + "If you did not perform this change, please contact Stepway technical administration immediately.\n\n"
                    + "Best regards,\nStepway Trainings Security Team";
            emailService.sendSimpleEmail(saved.getEmail(), subject, body);
        }

        return ResponseEntity.ok(saved);
    }
}