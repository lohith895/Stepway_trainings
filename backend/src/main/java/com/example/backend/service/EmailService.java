package com.example.backend.service;

import com.example.backend.model.Enrollment;
import com.example.backend.model.MailSettings;
import com.example.backend.model.Training;
import com.example.backend.repository.MailSettingsRepository;
import jakarta.mail.AuthenticationFailedException;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailAuthenticationException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.io.UnsupportedEncodingException;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Properties;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);
    private static final String DEFAULT_SETTINGS_ID = "default";

    public record MailDispatchResult(boolean sent, boolean configured, String message) {
    }

    private record ActiveMailConfig(
            String host,
            int port,
            String username,
            String password,
            String fromAddress,
            String fromName,
            String source) {
    }

    private final JavaMailSender fallbackMailSender;
    private final MailSettingsRepository mailSettingsRepository;

    @Value("${spring.mail.host:smtp.gmail.com}")
    private String envHost;

    @Value("${spring.mail.port:587}")
    private int envPort;

    @Value("${spring.mail.username:}")
    private String envUsername;

    @Value("${spring.mail.password:}")
    private String envPassword;

    @Value("${app.mail.from:}")
    private String envFrom;

    @Value("${app.mail.from-name:Stepway Trainings}")
    private String envFromName;

    @Value("${app.frontend.url:http://localhost:5176}")
    private String frontendUrl;

    public EmailService(JavaMailSender fallbackMailSender,
            MailSettingsRepository mailSettingsRepository) {
        this.fallbackMailSender = fallbackMailSender;
        this.mailSettingsRepository = mailSettingsRepository;
    }

    private boolean isValidCredentialPair(String username, String password) {
        if (username == null || username.isBlank() || password == null || password.isBlank()) {
            return false;
        }
        String lowerUser = username.trim().toLowerCase();
        String lowerPass = password.trim().toLowerCase();
        return !lowerUser.contains("your-email")
                && !lowerUser.equals("example@gmail.com")
                && !lowerPass.contains("your-app-password")
                && !lowerPass.contains("your-16-char-app-password");
    }

    private ActiveMailConfig resolveActiveConfig() {
        Optional<MailSettings> storedOpt = mailSettingsRepository.findById(DEFAULT_SETTINGS_ID);
        if (storedOpt.isPresent()) {
            MailSettings stored = storedOpt.get();
            if (isValidCredentialPair(stored.getUsername(), stored.getPassword())) {
                String host = (stored.getHost() != null && !stored.getHost().isBlank())
                        ? stored.getHost().trim()
                        : "smtp.gmail.com";
                int port = (stored.getPort() != null && stored.getPort() > 0) ? stored.getPort() : 587;
                String username = stored.getUsername().trim();
                String password = stored.getPassword().replaceAll("\\s+", "");
                String fromAddr = (stored.getFromAddress() != null && !stored.getFromAddress().isBlank())
                        ? stored.getFromAddress().trim()
                        : username;
                String fromName = (stored.getFromName() != null && !stored.getFromName().isBlank())
                        ? stored.getFromName().trim()
                        : "Stepway Trainings";
                return new ActiveMailConfig(host, port, username, password, fromAddr, fromName, "admin-settings");
            }
        }

        if (isValidCredentialPair(envUsername, envPassword)) {
            String host = (envHost != null && !envHost.isBlank()) ? envHost.trim() : "smtp.gmail.com";
            int port = envPort > 0 ? envPort : 587;
            String username = envUsername.trim();
            String password = envPassword.replaceAll("\\s+", "");
            String fromAddr = (envFrom != null && !envFrom.isBlank() && !envFrom.toLowerCase().contains("your-email"))
                    ? envFrom.trim()
                    : username;
            String fromName = (envFromName != null && !envFromName.isBlank()) ? envFromName.trim()
                    : "Stepway Trainings";
            return new ActiveMailConfig(host, port, username, password, fromAddr, fromName, "environment");
        }

        return new ActiveMailConfig(
                envHost != null ? envHost : "smtp.gmail.com",
                envPort > 0 ? envPort : 587,
                "",
                "",
                "",
                (envFromName != null && !envFromName.isBlank()) ? envFromName : "Stepway Trainings",
                "none");
    }

    /**
     * Checks whether real SMTP credentials are available from Admin settings or
     * environment/.env.
     */
    public boolean isMailConfigured() {
        return !"none".equals(resolveActiveConfig().source());
    }

    private JavaMailSender buildMailSender(ActiveMailConfig cfg) {
        if ("none".equals(cfg.source())) {
            return fallbackMailSender;
        }
        JavaMailSenderImpl sender = new JavaMailSenderImpl();
        sender.setHost(cfg.host());
        sender.setPort(cfg.port());
        sender.setUsername(cfg.username());
        sender.setPassword(cfg.password());
        sender.setDefaultEncoding("UTF-8");

        Properties props = sender.getJavaMailProperties();
        props.put("mail.transport.protocol", "smtp");
        props.put("mail.smtp.auth", "true");
        if (cfg.port() == 465) {
            props.put("mail.smtp.ssl.enable", "true");
            props.put("mail.smtp.starttls.enable", "false");
        } else {
            props.put("mail.smtp.starttls.enable", "true");
            props.put("mail.smtp.starttls.required", "true");
        }
        props.put("mail.smtp.connectiontimeout", "15000");
        props.put("mail.smtp.timeout", "15000");
        props.put("mail.smtp.writetimeout", "15000");
        return sender;
    }

    /**
     * Returns safe SMTP status metadata for the Admin Portal (never exposes the
     * password).
     */
    public Map<String, Object> getMailStatus() {
        ActiveMailConfig cfg = resolveActiveConfig();
        boolean configured = !"none".equals(cfg.source());
        Map<String, Object> status = new LinkedHashMap<>();
        status.put("configured", configured);
        status.put("source", cfg.source());
        status.put("host", cfg.host());
        status.put("port", cfg.port());
        status.put("username", cfg.username());
        status.put("from", cfg.fromAddress());
        status.put("fromName", cfg.fromName());
        status.put("hasPassword", configured);
        status.put("setupGuide", configured
                ? "SMTP is configured (" + cfg.source() + ") and ready to dispatch acceptance emails."
                : "Enter your Gmail address & 16-character Gmail App Password below (or set MAIL_USERNAME & MAIL_PASSWORD in .env).");
        return status;
    }

    /**
     * Saves SMTP credentials to MongoDB so Admin can configure mail directly in UI
     * without restarting.
     */
    public Map<String, Object> saveMailSettings(String host, Integer port, String username,
            String password, String fromAddress, String fromName) {
        String cleanHost = (host != null && !host.isBlank()) ? host.trim() : "smtp.gmail.com";
        int cleanPort = (port != null && port > 0 && port <= 65535) ? port : 587;
        String cleanUsername = username != null ? username.trim() : "";

        Optional<MailSettings> existingOpt = mailSettingsRepository.findById(DEFAULT_SETTINGS_ID);
        String cleanPassword = (password != null && !password.isBlank())
                ? password.replaceAll("\\s+", "")
                : (existingOpt.isPresent() ? existingOpt.get().getPassword() : "");

        if (cleanUsername.isEmpty()) {
            throw new IllegalArgumentException("Sender Gmail / SMTP username is required.");
        }
        if (cleanPassword.isEmpty()) {
            throw new IllegalArgumentException("Gmail 16-character App Password (or SMTP password) is required.");
        }
        if (!isValidCredentialPair(cleanUsername, cleanPassword)) {
            throw new IllegalArgumentException("Please enter real SMTP credentials instead of placeholder values.");
        }

        MailSettings settings = existingOpt.orElseGet(MailSettings::new);
        settings.setId(DEFAULT_SETTINGS_ID);
        settings.setHost(cleanHost);
        settings.setPort(cleanPort);
        settings.setUsername(cleanUsername);
        settings.setPassword(cleanPassword);
        settings.setFromAddress((fromAddress != null && !fromAddress.isBlank()) ? fromAddress.trim() : cleanUsername);
        settings.setFromName((fromName != null && !fromName.isBlank()) ? fromName.trim() : "Stepway Trainings");
        settings.setUpdatedAt(LocalDateTime.now());
        mailSettingsRepository.save(settings);

        log.info("Updated SMTP mail settings for username={} host={}:{}", cleanUsername, cleanHost, cleanPort);
        return getMailStatus();
    }

    public void sendSimpleEmail(String to, String subject, String body) {
        sendSimpleEmailSync(to, subject, body);
    }

    public MailDispatchResult sendSimpleEmailSync(String to, String subject, String body) {
        ActiveMailConfig cfg = resolveActiveConfig();
        if ("none".equals(cfg.source())) {
            String msg = "SMTP credentials are not configured. Set MAIL_USERNAME & MAIL_PASSWORD in environment variables or Admin Mail Settings.";
            log.warn("Simple email to {} skipped: {}", to, msg);
            return new MailDispatchResult(false, false, msg);
        }
        try {
            JavaMailSender sender = buildMailSender(cfg);
            SimpleMailMessage message = new SimpleMailMessage();
            if (!cfg.fromAddress().isBlank()) {
                message.setFrom(cfg.fromAddress());
            }
            message.setTo(to);
            message.setSubject(subject);
            message.setText(body);
            sender.send(message);
            log.info("Email sent successfully to {} via {}", to, cfg.source());
            return new MailDispatchResult(true, true, "Email delivered to " + to + ".");
        } catch (MailAuthenticationException e) {
            String msg = "SMTP authentication failed for " + cfg.username()
                    + ". Ensure 2-Step Verification is ON and use a 16-character Gmail App Password.";
            log.warn("Simple email auth failed for {}: {}", to, e.getMessage());
            return new MailDispatchResult(false, true, msg);
        } catch (Exception e) {
            String msg = "SMTP dispatch failed for " + to + ": " + e.getMessage();
            log.warn("Could not dispatch email via SMTP to {}: {}", to, e.getMessage());
            return new MailDispatchResult(false, true, msg);
        }
    }

    public void sendHtmlEmail(String to, String subject, String htmlContent) {
        sendHtmlEmailSync(to, subject, htmlContent);
    }

    /**
     * Sends an HTML email synchronously and returns explicit delivery/configuration
     * feedback.
     */
    public MailDispatchResult sendHtmlEmailSync(String to, String subject, String htmlContent) {
        ActiveMailConfig cfg = resolveActiveConfig();
        if ("none".equals(cfg.source())) {
            String msg = "SMTP credentials are not configured yet. Save Gmail/SMTP credentials in Admin Mail Setup (or .env).";
            log.warn("HTML email to {} skipped: {}", to, msg);
            return new MailDispatchResult(false, false, msg);
        }
        if (to == null || to.isBlank()) {
            return new MailDispatchResult(false, true, "Recipient email address is empty.");
        }

        try {
            JavaMailSender sender = buildMailSender(cfg);
            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            if (!cfg.fromAddress().isBlank()) {
                try {
                    helper.setFrom(new InternetAddress(cfg.fromAddress(), cfg.fromName(), "UTF-8"));
                } catch (UnsupportedEncodingException ignored) {
                    helper.setFrom(cfg.fromAddress());
                }
            }
            helper.setTo(to.trim());
            helper.setSubject(subject);
            helper.setText(htmlContent, true);
            sender.send(message);
            log.info("HTML email dispatched successfully to {} via {}", to, cfg.source());
            return new MailDispatchResult(true, true, "Email delivered to " + to.trim() + ".");
        } catch (MailAuthenticationException e) {
            String msg = "SMTP authentication failed for " + cfg.username()
                    + ". Ensure 2-Step Verification is ON and use a 16-character Gmail App Password.";
            log.warn("HTML email auth failed for {}: {}", to, e.getMessage());
            return new MailDispatchResult(false, true, msg);
        } catch (MessagingException | RuntimeException e) {
            String msg = (e.getCause() instanceof AuthenticationFailedException)
                    ? "SMTP authentication failed for " + cfg.username()
                            + ". Verify your 16-character Gmail App Password."
                    : "SMTP dispatch failed for " + to + ": " + e.getMessage();
            log.warn("HTML email dispatch failed for {}: {}", to, e.getMessage());
            return new MailDispatchResult(false, true, msg);
        }
    }

    /**
     * Sends a diagnostic test email to verify SMTP delivery end-to-end.
     */
    public MailDispatchResult sendTestEmail(String to) {
        ActiveMailConfig cfg = resolveActiveConfig();
        String recipient = (to != null && !to.isBlank()) ? to.trim() : cfg.fromAddress();
        if (recipient.isBlank()) {
            return new MailDispatchResult(false, !"none".equals(cfg.source()),
                    "Please enter a recipient email address.");
        }
        String subject = "Stepway Trainings - SMTP Test Email";
        String html = """
                <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #E6EDD3; border-radius: 14px; background-color: #FBFAF3;">
                    <h2 style="color: #1A1A1A; margin: 0 0 6px 0;">Stepway <span style="color: #7A9A1E;">Trainings</span></h2>
                    <div style="height: 3px; width: 52px; background: #7A9A1E; border-radius: 2px; margin-bottom: 16px;"></div>
                    <p style="color: #1A1A1A; font-size: 15px;">SMTP email delivery is working properly.</p>
                    <p style="color: #475569; font-size: 13px;">
                        Acceptance emails will now automatically reach students whenever portal access is switched ON.
                    </p>
                </div>
                """;
        return sendHtmlEmailSync(recipient, subject, html);
    }

    public void sendRegistrationPendingEmail(String name, String email, String trainingId) {
        String subject = "Stepway Trainings - Registration Under Review";
        String html = """
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 28px; border: 1px solid #E6EDD3; border-radius: 14px; background-color: #FBFAF3;">
                    <h2 style="color: #1A1A1A; margin: 0 0 4px 0;">Stepway <span style="color: #7A9A1E;">Trainings</span></h2>
                    <div style="height: 3px; width: 56px; background: #7A9A1E; border-radius: 2px; margin-bottom: 20px;"></div>
                    <p style="color: #1A1A1A; font-size: 15px;">Hello <strong>%s</strong>,</p>
                    <p style="color: #374151; font-size: 15px; line-height: 1.6;">
                        Thank you for registering with Stepway Trainings. Your application is now under review.
                        We will notify you when an administrator completes the review.
                    </p>
                    <p style="color: #374151; font-size: 14px;"><strong>Training ID:</strong> %s</p>
                    <p style="color: #374151; font-size: 14px;">You can sign in after your registration has been approved.</p>
                    <hr style="border: none; border-top: 1px solid #E6EDD3; margin: 24px 0;" />
                    <p style="color: #94a3b8; font-size: 12px; text-align: center;">&copy; Stepway Trainings. All rights reserved.</p>
                </div>
                """.formatted(escapeHtml(name), escapeHtml(trainingId));
        sendHtmlEmail(email, subject, html);
    }

    /**
     * Sends the "Registration Approved" acceptance email to a student once an admin
     * approves their account.
     * Returns explicit delivery status so the Admin UI knows whether the mail was
     * delivered or failed.
     */
    public MailDispatchResult sendRegistrationApprovedEmail(String name, String email, String trainingId,
            String courseType, List<String> accessiblePortals) {
        return sendRegistrationApprovedEmail(name, email, trainingId, courseType, accessiblePortals, null, null);
    }

    /**
     * Sends the "Registration Approved" acceptance email to a student once an admin approves their account.
     * Includes the admin-assigned course (for which payment was verified) and the student's login credentials.
     */
    public MailDispatchResult sendRegistrationApprovedEmail(String name, String email, String trainingId,
                                                            String courseType, List<String> accessiblePortals,
                                                            String loginPassword, Double amountPaid) {
        String safeName = escapeHtml(name != null ? name : "Student");
        String safeTrainingId = escapeHtml(trainingId != null ? trainingId : "-");
        String safeEmail = escapeHtml(email != null ? email : "");
        String safeCourseType = escapeHtml((courseType != null && !courseType.isBlank()) ? courseType : "All three courses");
        String safePassword = (loginPassword != null && !loginPassword.isBlank())
                ? escapeHtml(loginPassword)
                : "Use the password you set at registration";
        String paymentSummary = (amountPaid != null && amountPaid > 0)
                ? String.format("<p style=\"margin: 6px 0; color: #1A1A1A;\"><strong>Payment Verified:</strong> &#8377;%.0f</p>", amountPaid)
                : "";
        String safeLoginUrl = escapeHtml(frontendUrl != null && !frontendUrl.isBlank() ? frontendUrl : "http://localhost:5176");

        StringBuilder portalItems = new StringBuilder();
        List<String> portals = (accessiblePortals != null && !accessiblePortals.isEmpty())
                ? accessiblePortals : List.of("gst", "incometax", "ewaybill");
        for (String key : portals) {
            String label = switch (key.toLowerCase()) {
                case "gst" -> "GST demo portal";
                case "incometax" -> "Income tax demo portal";
                case "ewaybill" -> "E-way bill demo portal";
                default -> escapeHtml(key);
            };
            portalItems.append("<li style=\"margin: 4px 0;\">").append(label).append("</li>");
        }

        String subject = "Stepway Trainings - Registration Approved (" + safeCourseType + ")";
        String html = """
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 28px; border: 1px solid #E6EDD3; border-radius: 14px; background-color: #FBFAF3;">
                <h2 style="color: #1A1A1A; margin: 0 0 4px 0;">Stepway <span style="color: #7A9A1E;">Trainings</span></h2>
                <div style="height: 3px; width: 56px; background: #7A9A1E; border-radius: 2px; margin-bottom: 20px;"></div>

                <p style="color: #1A1A1A; font-size: 15px;">Hello <strong>%s</strong>,</p>
                <p style="color: #374151; font-size: 15px; line-height: 1.6;">
                    Great news! Your registration for <strong>%s</strong> has been
                    <strong style="color: #15803d;">approved</strong> by the administrator following payment verification.
                    Please log in using the credentials below:
                </p>

                <div style="background-color: #ffffff; border-radius: 10px; padding: 16px 18px; margin: 20px 0; border: 1px solid #E6EDD3;">
                    <p style="margin: 6px 0; color: #1A1A1A;"><strong>Training ID:</strong> %s</p>
                    <p style="margin: 6px 0; color: #1A1A1A;"><strong>Login Email:</strong> %s</p>
                    <p style="margin: 6px 0; color: #1A1A1A;"><strong>Type of course:</strong> %s</p>
                    <p style="margin: 6px 0; color: #1A1A1A;"><strong>Course Assigned:</strong> %s</p>
                    %s
                    <p style="margin: 6px 0; color: #1A1A1A;"><strong>Username:</strong> %s</p>
                    <p style="margin: 6px 0; color: #1A1A1A;"><strong>Password:</strong> %s</p>
                    <p style="margin: 10px 0 4px 0; color: #1A1A1A;"><strong>Portals you can access:</strong></p>
                    <ul style="margin: 0; padding-left: 20px; color: #374151;">%s</ul>
                </div>

                <div style="margin: 22px 0; text-align: center;">
                    <a href="%s" style="display: inline-block; background-color: #5b9a11; color: #ffffff; text-decoration: none; font-weight: 700; padding: 12px 24px; border-radius: 8px; font-size: 14px;">
                        Sign In to Stepway Portal
                    </a>
                </div>

                <p style="color: #374151; font-size: 14px;">Welcome aboard, and all the best with your training!</p>
                <p style="color: #374151; font-size: 14px; margin-top: 18px;">Best regards,<br/><strong>Stepway Trainings Team</strong></p>
                <hr style="border: none; border-top: 1px solid #E6EDD3; margin: 24px 0;" />
                <p style="color: #94a3b8; font-size: 12px; text-align: center;">&copy; Stepway Trainings. All rights reserved.</p>
            </div>
            """.formatted(safeName, safeCourseType, safeTrainingId, safeEmail, safeCourseType, safeCourseType,
                paymentSummary, safeEmail, safePassword, portalItems.toString(), safeLoginUrl);

        MailDispatchResult result = sendHtmlEmailSync(email, subject, html);
        if (result.sent()) {
            log.info("Acceptance email delivered to {}", email);
        } else {
            log.warn("Acceptance email not delivered to {}: {}", email, result.message());
        }
        return result;
    }

    public void sendEnrollmentConfirmation(Enrollment enrollment, Training training) {
        String subject = "Enrollment Confirmed: " + training.getTitle() + " - Stepway Trainings";
        String html = """
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
                    <h2 style="color: #4f46e5; margin-bottom: 8px;">Welcome to Stepway Trainings!</h2>
                    <p style="color: #475569; font-size: 15px;">Hi %s,</p>
                    <p style="color: #475569; font-size: 15px;">Your enrollment in <strong>%s</strong> has been confirmed.</p>

                    <div style="background-color: #f8fafc; border-radius: 8px; padding: 16px; margin: 20px 0; border: 1px solid #cbd5e1;">
                        <p style="margin: 6px 0; color: #1e293b;"><strong>Course:</strong> %s</p>
                        <p style="margin: 6px 0; color: #1e293b;"><strong>Category:</strong> %s</p>
                        <p style="margin: 6px 0; color: #1e293b;"><strong>Duration:</strong> %s</p>
                        <p style="margin: 6px 0; color: #1e293b;"><strong>Instructor:</strong> %s</p>
                        <p style="margin: 6px 0; color: #1e293b;"><strong>Tuition Fee:</strong> $%s</p>
                        <p style="margin: 6px 0; color: #1e293b;"><strong>Enrollment ID:</strong> %s</p>
                    </div>

                    <p style="color: #475569; font-size: 14px;">Our admissions team will contact you shortly with syllabus materials and class schedule details.</p>
                    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
                    <p style="color: #94a3b8; font-size: 12px; text-align: center;">&copy; Stepway Trainings Platform. All rights reserved.</p>
                </div>
                """
                .formatted(
                        escapeHtml(enrollment.getStudentName()),
                        escapeHtml(training.getTitle()),
                        escapeHtml(training.getTitle()),
                        escapeHtml(training.getCategory()),
                        escapeHtml(training.getDuration()),
                        escapeHtml(training.getInstructor()),
                        String.format("%.2f", training.getPrice()),
                        escapeHtml(enrollment.getId()));

        sendHtmlEmail(enrollment.getStudentEmail(), subject, html);
    }

    private String escapeHtml(String value) {
        if (value == null)
            return "";
        return value
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
