package com.example.backend.service;

import com.example.backend.config.TimeSlotCatalog;
import com.example.backend.model.Enquiry;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@Slf4j
public class WhatsAppService {

    public record SendResult(boolean sent, String messageId, String error) {
    }

    private final TimeSlotCatalog timeSlotCatalog;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    @Value("${WA_API_VERSION:v21.0}")
    private String apiVersion;

    @Value("${WA_PHONE_NUMBER_ID:}")
    private String phoneNumberId;

    @Value("${WA_ACCESS_TOKEN:}")
    private String accessToken;

    @Value("${WA_APP_SECRET:}")
    private String appSecret;

    @Value("${ADMIN_WHATSAPP_NUMBERS:919010952291}")
    private String adminNumbersCsv;

    @Value("${WA_TEMPLATE_NEW_ENQUIRY:stepway_new_enquiry}")
    private String templateNewEnquiry;

    @Value("${WA_TEMPLATE_FOLLOWUP:stepway_followup_reminder}")
    private String templateFollowUp;

    public WhatsAppService(TimeSlotCatalog timeSlotCatalog) {
        this.timeSlotCatalog = timeSlotCatalog;
    }

    public boolean isConfigured() {
        return phoneNumberId != null && !phoneNumberId.isBlank()
                && accessToken != null && !accessToken.isBlank();
    }

    public List<String> getAdminRecipients() {
        List<String> list = new ArrayList<>();
        if (adminNumbersCsv == null || adminNumbersCsv.isBlank()) {
            return list;
        }
        for (String part : adminNumbersCsv.split(",")) {
            String digits = part.replaceAll("[^0-9]", "");
            if (!digits.isEmpty()) {
                list.add(digits);
            }
        }
        return list;
    }

    public SendResult sendNewEnquiryAlert(Enquiry enquiry) {
        String receivedIst = TimeSlotCatalog.formatInstantIst(
                enquiry.getLastSubmittedAt() != null ? enquiry.getLastSubmittedAt() : Instant.now());
        String batchLabel = "offline".equalsIgnoreCase(enquiry.getBatch()) ? "Offline" : "Online";
        List<String> params = List.of(
                sanitizeParam(enquiry.getName()),
                sanitizeParam("+91 " + enquiry.getMobile()),
                sanitizeParam(enquiry.getEmail()),
                sanitizeParam(batchLabel),
                sanitizeParam(receivedIst)
        );
        return sendToAllAdmins(templateNewEnquiry, params);
    }

    public SendResult sendFollowUpReminder(Enquiry enquiry) {
        String slotKey = enquiry.getFollowUp() != null ? enquiry.getFollowUp().getSlot() : "";
        String slotLabel = timeSlotCatalog.findByKey(slotKey)
                .map(slot -> slot.label())
                .orElse(slotKey);
        String dateDisplay = enquiry.getFollowUp() != null
                ? TimeSlotCatalog.formatDateIst(enquiry.getFollowUp().getDate())
                : "";
        String batchLabel = "offline".equalsIgnoreCase(enquiry.getBatch()) ? "Offline" : "Online";
        List<String> params = List.of(
                sanitizeParam(enquiry.getName()),
                sanitizeParam("+91 " + enquiry.getMobile()),
                sanitizeParam(slotLabel),
                sanitizeParam(dateDisplay),
                sanitizeParam(batchLabel)
        );
        return sendToAllAdmins(templateFollowUp, params);
    }

    private SendResult sendToAllAdmins(String templateName, List<String> params) {
        List<String> recipients = getAdminRecipients();
        if (recipients.isEmpty()) {
            return new SendResult(false, null, "No ADMIN_WHATSAPP_NUMBERS configured");
        }
        if (!isConfigured()) {
            return new SendResult(false, null, "WhatsApp Cloud API credentials (WA_PHONE_NUMBER_ID / WA_ACCESS_TOKEN) not configured");
        }

        String firstMessageId = null;
        List<String> errors = new ArrayList<>();
        for (String recipient : recipients) {
            SendResult res = sendTemplate(recipient, templateName, params);
            if (res.sent()) {
                if (firstMessageId == null) {
                    firstMessageId = res.messageId();
                }
            } else {
                errors.add(recipient + ": " + res.error());
            }
        }
        if (firstMessageId != null && errors.isEmpty()) {
            return new SendResult(true, firstMessageId, null);
        }
        if (firstMessageId != null) {
            return new SendResult(true, firstMessageId, String.join("; ", errors));
        }
        return new SendResult(false, null, String.join("; ", errors));
    }

    public SendResult sendTemplate(String to, String templateName, List<String> params) {
        if (!isConfigured()) {
            return new SendResult(false, null, "WhatsApp Cloud API not configured");
        }
        String cleanTo = to == null ? "" : to.replaceAll("[^0-9]", "");
        if (cleanTo.isEmpty()) {
            return new SendResult(false, null, "Empty recipient number");
        }

        try {
            List<Map<String, String>> bodyParams = new ArrayList<>();
            for (String p : params) {
                bodyParams.add(Map.of("type", "text", "text", sanitizeParam(p)));
            }

            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("messaging_product", "whatsapp");
            payload.put("to", cleanTo);
            payload.put("type", "template");
            payload.put("template", Map.of(
                    "name", templateName,
                    "language", Map.of("code", "en"),
                    "components", List.of(Map.of(
                            "type", "body",
                            "parameters", bodyParams
                    ))
            ));

            String url = String.format("https://graph.facebook.com/%s/%s/messages", apiVersion, phoneNumberId);
            String json = objectMapper.writeValueAsString(payload);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(10))
                    .header("Authorization", "Bearer " + accessToken)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                JsonNode root = objectMapper.readTree(response.body());
                String messageId = root.path("messages").path(0).path("id").asString(null);
                log.info("WhatsApp template={} delivered to={} messageId={}", templateName, cleanTo, messageId);
                return new SendResult(true, messageId, null);
            }

            JsonNode errRoot = objectMapper.readTree(response.body());
            JsonNode errNode = errRoot.path("error");
            int metaCode = errNode.path("code").asInt(response.statusCode());
            String metaMsg = errNode.path("message").asString("HTTP " + response.statusCode());
            String structured = "Meta error " + metaCode + ": " + metaMsg;
            log.warn("WhatsApp send failed template={} to={} code={} message={}", templateName, cleanTo, metaCode, metaMsg);
            return new SendResult(false, null, structured);
        } catch (Exception e) {
            log.warn("WhatsApp send exception template={} to={} error={}", templateName, cleanTo, e.getMessage());
            return new SendResult(false, null, e.getMessage());
        }
    }

    public boolean verifyWebhookSignature(String rawBody, String signatureHeader) {
        if (appSecret == null || appSecret.isBlank()) {
            return true; // Skip HMAC check only if WA_APP_SECRET is unset
        }
        if (signatureHeader == null || !signatureHeader.startsWith("sha256=")) {
            return false;
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(appSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] digest = mac.doFinal(rawBody.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder("sha256=");
            for (byte b : digest) {
                hex.append(String.format("%02x", b));
            }
            return MessageDigest.isEqual(
                    hex.toString().getBytes(StandardCharsets.UTF_8),
                    signatureHeader.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            log.warn("Webhook signature verification error: {}", e.getMessage());
            return false;
        }
    }

    public static String sanitizeParam(String raw) {
        if (raw == null) return "-";
        String stripped = raw.replaceAll("<[^>]*>", " ")
                .replaceAll("[\\r\\n\\t]+", " ")
                .replaceAll("\\s+", " ")
                .trim();
        if (stripped.isEmpty()) return "-";
        return stripped.length() > 120 ? stripped.substring(0, 120) : stripped;
    }
}
