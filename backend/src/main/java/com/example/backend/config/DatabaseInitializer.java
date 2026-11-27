package com.example.backend.config;

import com.example.backend.model.DemoPortal;
import com.example.backend.model.StudentProfile;
import com.example.backend.model.User;
import com.example.backend.model.VerificationActivityLog;
import com.example.backend.model.VerificationApplication;
import com.example.backend.repository.DemoPortalRepository;
import com.example.backend.repository.StudentProfileRepository;
import com.example.backend.repository.UserRepository;
import com.example.backend.repository.VerificationApplicationRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Configuration
@Slf4j
public class DatabaseInitializer {

    private final UserRepository userRepository;
    private final StudentProfileRepository profileRepository;
    private final DemoPortalRepository portalRepository;
    private final VerificationApplicationRepository verificationApplicationRepository;
    @Value("${app.seed-data.enabled:true}")
    private boolean seedDataEnabled;
    @Value("${app.seed-demo-users:true}")
    private boolean seedDemoUsers;
    private static final BCryptPasswordEncoder PASSWORD_ENCODER = new BCryptPasswordEncoder();

    public DatabaseInitializer(
            UserRepository userRepository,
            StudentProfileRepository profileRepository,
            DemoPortalRepository portalRepository,
            VerificationApplicationRepository verificationApplicationRepository) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.portalRepository = portalRepository;
        this.verificationApplicationRepository = verificationApplicationRepository;
    }

    @Bean
    public CommandLineRunner initDatabase() {
        return args -> {
            if (!seedDataEnabled) {
                log.info("Database seeding is disabled.");
                return;
            }
            seedStudentProfile();
            seedDemoPortals();
            if (seedDemoUsers) {
                seedUsers();
            } else {
                log.info("Demo user seeding is disabled.");
            }
            seedVerificationApplications();
        };
    }

    private void seedStudentProfile() {
        Optional<StudentProfile> lohithOpt = profileRepository.findByEmailIgnoreCase("lohith@example.com");
        if (lohithOpt.isEmpty()) {
            log.info("Seeding Student Profile in MongoDB for A. Lohith...");
            StudentProfile lohith = StudentProfile.builder()
                    .name("A. Lohith")
                    .email("lohith@example.com")
                    .trainingId("ST-2026-014")
                    .course("Professional Accountant Training Course")
                    .courseType("All three courses")
                    .accessiblePortals(List.of("gst", "incometax", "ewaybill"))
                    .batch("2026")
                    .status("Active")
                    .paymentVerified(true)
                    .amountPaid(0.0)
                    .portalAccessEnabled(true)
                    .ipAddress("192.168.1.24")
                    .phone("+91 98765 43210")
                    .address("Plot 42, Hitech City")
                    .city("Hyderabad")
                    .state("Telangana")
                    .pincode("500081")
                    .avatarInitials("AL")
                    .updatedAt(LocalDateTime.now())
                    .build();
            profileRepository.save(lohith);
            log.info("Student Profile seeded successfully.");
        } else {
            StudentProfile lohith = lohithOpt.get();
            lohith.setCourse("Professional Accountant Training Course");
            if (lohith.getCourseType() == null || lohith.getCourseType().isBlank()) {
                lohith.setCourseType("All three courses");
            }
            if (lohith.getAccessiblePortals() == null || lohith.getAccessiblePortals().isEmpty()) {
                lohith.setAccessiblePortals(List.of("gst", "incometax", "ewaybill"));
            }
            if ("Active".equalsIgnoreCase(lohith.getStatus())) {
                lohith.setPortalAccessEnabled(true);
                lohith.setPaymentVerified(true);
            }
            profileRepository.save(lohith);
        }
    }

    private void seedDemoPortals() {
        if (portalRepository.count() > 0)
            return;

        log.info("Seeding Demo Portals in MongoDB...");
        List<DemoPortal> defaultPortals = List.of(
                DemoPortal.builder()
                        .title("GST demo portal")
                        .iconKey("gst")
                        .url("https://169.58.11.139/#home")
                        .description("Hands-on sandbox for GST returns and tax compliance simulation.")
                        .orderIndex(1)
                        .build(),
                DemoPortal.builder()
                        .title("Income tax demo portal")
                        .iconKey("incometax")
                        .url("https://eportal.incometax.gov.in/iec/foservices/#/login")
                        .description("Simulation portal for electronic return filing and tax computation.")
                        .orderIndex(2)
                        .build(),
                DemoPortal.builder()
                        .title("E-way bill demo portal")
                        .iconKey("ewaybill")
                        .url("https://ewaybillgst.gov.in/")
                        .description("Consignment generation and transport tracking platform simulation.")
                        .orderIndex(3)
                        .build());
        portalRepository.saveAll(defaultPortals);
        log.info("Demo Portals seeded successfully.");
    }

    private void seedUsers() {
        LocalDateTime now = LocalDateTime.now();
        Optional<User> lohithOpt = userRepository.findByEmailIgnoreCase("lohith@example.com");
        if (lohithOpt.isEmpty()) {
            userRepository.save(User.builder()
                    .name("A. Lohith")
                    .email("lohith@example.com")
                    .password(PASSWORD_ENCODER.encode("lohith123"))
                    .role("STUDENT")
                    .phone("+91 98765 43210")
                    .address("Plot 42, Hitech City")
                    .city("Hyderabad")
                    .state("Telangana")
                    .pincode("500081")
                    .ipAddress("192.168.1.24")
                    .courseType("All three courses")
                    .accessiblePortals(List.of("gst", "incometax", "ewaybill"))
                    .status("APPROVED")
                    .isApproved(true)
                    .paymentVerified(true)
                    .amountPaid(0.0)
                    .portalAccessEnabled(true)
                    .createdAt(now)
                    .build());
            log.info("Successfully seeded lohith@example.com into MongoDB.");
        } else {
            User u = lohithOpt.get();
            if (u.getCourseType() == null || u.getCourseType().isBlank()) {
                u.setCourseType("All three courses");
            }
            if (u.getAccessiblePortals() == null || u.getAccessiblePortals().isEmpty()) {
                u.setAccessiblePortals(List.of("gst", "incometax", "ewaybill"));
            }
            if ("APPROVED".equalsIgnoreCase(u.getStatus()) && u.isApproved()) {
                u.setPortalAccessEnabled(true);
                u.setPaymentVerified(true);
            }
            userRepository.save(u);
        }

        Optional<User> adminOpt = userRepository.findByEmailIgnoreCase("admin@stepway.com");
        if (adminOpt.isEmpty()) {
            userRepository.save(User.builder()
                    .name("Admin User")
                    .email("admin@stepway.com")
                    .password(PASSWORD_ENCODER.encode("admin123"))
                    .role("ADMIN")
                    .courseType("All three courses")
                    .accessiblePortals(List.of("gst", "incometax", "ewaybill"))
                    .status("APPROVED")
                    .isApproved(true)
                    .createdAt(now)
                    .build());
            log.info("Successfully seeded admin@stepway.com into MongoDB.");
        } else {
            User admin = adminOpt.get();
            admin.setApproved(true);
            admin.setStatus("APPROVED");
            userRepository.save(admin);
        }

        Optional<User> gopiOpt = userRepository.findByEmailIgnoreCase("gopinaik40@gmail.com");
        if (gopiOpt.isEmpty()) {
            userRepository.save(User.builder()
                    .name("Gopi Naik")
                    .email("gopinaik40@gmail.com")
                    .password(PASSWORD_ENCODER.encode("Gncs9652$"))
                    .role("ADMIN")
                    .phone("+91 9652371594")
                    .courseType("All three courses")
                    .accessiblePortals(List.of("gst", "incometax", "ewaybill"))
                    .status("APPROVED")
                    .isApproved(true)
                    .createdAt(now)
                    .build());
            log.info("Successfully seeded admin gopinaik40@gmail.com into MongoDB.");
        } else {
            User gopi = gopiOpt.get();
            gopi.setName("Gopi Naik");
            gopi.setRole("ADMIN");
            gopi.setPassword(PASSWORD_ENCODER.encode("Gncs9652$"));
            gopi.setApproved(true);
            gopi.setStatus("APPROVED");
            if (gopi.getPhone() == null || gopi.getPhone().isBlank()) {
                gopi.setPhone("+91 9652371594");
            }
            if (gopi.getAccessiblePortals() == null || gopi.getAccessiblePortals().isEmpty()) {
                gopi.setAccessiblePortals(List.of("gst", "incometax", "ewaybill"));
            }
            userRepository.save(gopi);
            log.info("Successfully updated admin credentials for gopinaik40@gmail.com in MongoDB.");
        }
    }

    private void seedVerificationApplications() {
        if (verificationApplicationRepository.count() > 0) {
            return;
        }
        log.info("Seeding baseline Verification Applications in MongoDB...");
        LocalDateTime subTime1 = LocalDateTime.of(2026, 11, 6, 10, 42);
        List<VerificationActivityLog> logs1 = new ArrayList<>();
        logs1.add(VerificationActivityLog.builder()
                .id(UUID.randomUUID().toString())
                .action("Application submitted by Ravi Kumar")
                .actor("Ravi Kumar")
                .timestamp(subTime1)
                .details("Application and identity proof documents uploaded successfully.")
                .type("INFO")
                .build());

        VerificationApplication app1 = VerificationApplication.builder()
                .applicationId("STW-2026-0148")
                .applicantName("Ravi Kumar")
                .applicantInitials("RK")
                .dob("14 Mar 2002")
                .email("ravi.kumar@email.com")
                .phone("+91 98765 43210")
                .course("Advanced Typing — Level 2")
                .documentType("Government ID proof")
                .documentNumber("XXXX-XXXX-4821")
                .rawDocumentNumber("5842-9912-4821")
                .documentFileName("ravi_kumar_identity.pdf")
                .documentPages(2)
                .extractedName("Ravi Kumar")
                .extractedDob("14 Mar 2002")
                .extractedDocNumber("XXXX-XXXX-4821")
                .extractedDocType("Government ID proof")
                .status("PENDING_REVIEW")
                .submissionDate(subTime1)
                .lastUpdated(subTime1)
                .automationStatus("READY_TO_RUN")
                .automationDurationMinutes(15)
                .automationProgress(0)
                .hasMismatch(false)
                .resubmissionCount(0)
                .activityLogs(logs1)
                .build();

        LocalDateTime subTime2 = LocalDateTime.of(2026, 11, 5, 14, 20);
        List<VerificationActivityLog> logs2 = new ArrayList<>();
        logs2.add(VerificationActivityLog.builder()
                .id(UUID.randomUUID().toString())
                .action("Resubmission requested by A. Lohith")
                .actor("A. Lohith")
                .timestamp(subTime2.plusHours(1))
                .details("Discrepancy in Name: Entered 'Priya Sharma' but uploaded Aadhaar shows 'Priya Kumari'. Please upload matching proof.")
                .type("RESUBMISSION")
                .build());
        logs2.add(VerificationActivityLog.builder()
                .id(UUID.randomUUID().toString())
                .action("Application submitted by Priya Sharma")
                .actor("Priya Sharma")
                .timestamp(subTime2)
                .details("Initial submission received with identity document.")
                .type("INFO")
                .build());

        VerificationApplication app2 = VerificationApplication.builder()
                .applicationId("STW-2026-0152")
                .applicantName("Priya Sharma")
                .applicantInitials("PS")
                .dob("22 Jul 2001")
                .email("priya.sharma@email.com")
                .phone("+91 98123 45678")
                .course("GST Professional Practitioner")
                .documentType("Government ID proof")
                .documentNumber("XXXX-XXXX-9021")
                .rawDocumentNumber("3412-8812-9021")
                .documentFileName("priya_sharma_aadhaar.pdf")
                .documentPages(2)
                .extractedName("Priya Kumari")
                .extractedDob("22 Jul 2001")
                .extractedDocNumber("XXXX-XXXX-9021")
                .extractedDocType("Government ID proof")
                .status("RESUBMISSION_REQUESTED")
                .submissionDate(subTime2)
                .lastUpdated(subTime2.plusHours(1))
                .automationStatus("MISMATCH_DETECTED")
                .automationDurationMinutes(15)
                .automationProgress(100)
                .hasMismatch(true)
                .mismatchFields(List.of("FULL_NAME"))
                .mismatchNotes("Applicant name 'Priya Sharma' does not match document name 'Priya Kumari'.")
                .resubmissionCount(1)
                .resubmissionReason("Name mismatch with submitted document")
                .resubmissionInstructions("Please provide valid document showing Priya Sharma or update your name.")
                .resubmissionRequestedAt(subTime2.plusHours(1))
                .reviewedBy("A. Lohith")
                .activityLogs(logs2)
                .build();

        LocalDateTime subTime3 = LocalDateTime.of(2026, 11, 4, 9, 15);
        List<VerificationActivityLog> logs3 = new ArrayList<>();
        logs3.add(VerificationActivityLog.builder()
                .id(UUID.randomUUID().toString())
                .action("Application approved by A. Lohith")
                .actor("A. Lohith")
                .timestamp(subTime3.plusMinutes(15))
                .details("15-minute verification automated check passed (100% field match). Approved.")
                .type("SUCCESS")
                .build());
        logs3.add(VerificationActivityLog.builder()
                .id(UUID.randomUUID().toString())
                .action("Automated 15-minute verification cycle completed: 100% Match")
                .actor("Automated Verification Engine")
                .timestamp(subTime3.plusMinutes(15))
                .details("Name, Date of Birth, and ID Number match document.")
                .type("AUTOMATION")
                .build());
        logs3.add(VerificationActivityLog.builder()
                .id(UUID.randomUUID().toString())
                .action("Application submitted by Karthik Verma")
                .actor("Karthik Verma")
                .timestamp(subTime3)
                .details("Submitted for Advanced Typing certification.")
                .type("INFO")
                .build());

        VerificationApplication app3 = VerificationApplication.builder()
                .applicationId("STW-2026-0135")
                .applicantName("Karthik Verma")
                .applicantInitials("KV")
                .dob("05 Dec 1999")
                .email("karthik.verma@email.com")
                .phone("+91 97654 32109")
                .course("Advanced Typing — Level 1")
                .documentType("Government ID proof")
                .documentNumber("XXXX-XXXX-6612")
                .rawDocumentNumber("9102-4412-6612")
                .documentFileName("karthik_verma_pan.pdf")
                .documentPages(1)
                .extractedName("Karthik Verma")
                .extractedDob("05 Dec 1999")
                .extractedDocNumber("XXXX-XXXX-6612")
                .extractedDocType("Government ID proof")
                .status("APPROVED")
                .submissionDate(subTime3)
                .lastUpdated(subTime3.plusMinutes(15))
                .automationStatus("PASSED")
                .automationDurationMinutes(15)
                .automationProgress(100)
                .hasMismatch(false)
                .resubmissionCount(0)
                .reviewedBy("A. Lohith")
                .reviewedAt(subTime3.plusMinutes(15))
                .reviewDecision("APPROVED")
                .decisionRemarks("Identity proof and course eligibility verified.")
                .activityLogs(logs3)
                .build();

        verificationApplicationRepository.saveAll(List.of(app1, app2, app3));
        log.info("Seeded verification applications: STW-2026-0148, STW-2026-0152, STW-2026-0135");
    }
}

