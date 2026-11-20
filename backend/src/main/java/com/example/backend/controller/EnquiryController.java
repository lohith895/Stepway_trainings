package com.example.backend.controller;

import com.example.backend.model.Enquiry;
import com.example.backend.model.EnquiryFields;
import com.example.backend.repository.EnquiryRepository;
import com.example.backend.service.EnquiryService;
import com.example.backend.service.WhatsAppService;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api")
@Slf4j
public class EnquiryController {

    private final EnquiryService enquiryService;
    private final WhatsAppService whatsAppService;
    private final MongoTemplate mongoTemplate;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${WA_WEBHOOK_VERIFY_TOKEN:}")
    private String webhookVerifyToken;

    public EnquiryController(
            EnquiryService enquiryService,
            WhatsAppService whatsAppService,
            EnquiryRepository enquiryRepository,
            MongoTemplate mongoTemplate) {
        this.enquiryService = enquiryService;
        this.whatsAppService = whatsAppService;
        this.mongoTemplate = mongoTemplate;
    }

    @PostMapping("/enquiries")
    public ResponseEntity<Map<String, Object>> submitEnquiry(
            @RequestBody Map<String, Object> body,
            HttpServletRequest request) {
        String name = str(body.get("name"));
        String mobile = str(body.get("mobile"));
        String email = str(body.get("email"));
        String batch = str(body.get("batch"));
        String honeypot = str(body.get("website"));
        String clientIp = AuthenticationController.extractClientIp(request);

        Enquiry saved = enquiryService.submitPublicEnquiry(name, mobile, email, batch, honeypot, clientIp);
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("success", true);
        response.put("message", "Thanks! Our team will contact you shortly.");
        response.put("id", saved != null && saved.getId() != null ? saved.getId() : "");
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/webhooks/whatsapp")
    public ResponseEntity<String> verifyWhatsAppWebhook(
            @RequestParam(name = "hub.mode", required = false) String mode,
            @RequestParam(name = "hub.verify_token", required = false) String verifyToken,
            @RequestParam(name = "hub.challenge", required = false) String challenge) {
        if ("subscribe".equals(mode)
                && webhookVerifyToken != null && !webhookVerifyToken.isBlank()
                && webhookVerifyToken.equals(verifyToken)) {
            return ResponseEntity.ok(challenge != null ? challenge : "");
        }
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Verification failed");
    }

    @PostMapping("/webhooks/whatsapp")
    public ResponseEntity<Map<String, Object>> handleWhatsAppWebhook(
            @RequestBody String rawBody,
            @RequestHeader(value = "X-Hub-Signature-256", required = false) String signature) {
        if (!whatsAppService.verifyWebhookSignature(rawBody, signature)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("ok", false));
        }
        try {
            JsonNode root = objectMapper.readTree(rawBody);
            for (JsonNode entry : root.path("entry")) {
                for (JsonNode change : entry.path("changes")) {
                    for (JsonNode statusNode : change.path("value").path("statuses")) {
                        String msgId = statusNode.path("id").asString(null);
                        String deliveryStatus = statusNode.path("status").asString(null);
                        if (msgId != null && deliveryStatus != null) {
                            mongoTemplate.updateFirst(
                                    Query.query(Criteria.where(EnquiryFields.WA_MESSAGE_ID).is(msgId)),
                                    new Update().set(EnquiryFields.WA_STATUS, deliveryStatus),
                                    Enquiry.class);
                            mongoTemplate.updateFirst(
                                    Query.query(Criteria.where(EnquiryFields.FOLLOWUP_REMINDER_MESSAGE_ID).is(msgId)),
                                    new Update().set(EnquiryFields.FOLLOWUP_REMINDER_STATUS, deliveryStatus),
                                    Enquiry.class);
                        }
                    }
                }
            }
        } catch (Exception e) {
            log.warn("Failed parsing WhatsApp webhook payload: {}", e.getMessage());
        }
        return ResponseEntity.ok(Map.of("ok", true));
    }

    private static String str(Object o) {
        return o == null ? "" : o.toString();
    }
}
