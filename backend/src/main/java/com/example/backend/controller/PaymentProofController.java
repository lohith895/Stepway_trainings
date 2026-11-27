package com.example.backend.controller;

import com.example.backend.model.PaymentProof;
import com.example.backend.model.User;
import com.example.backend.repository.PaymentProofRepository;
import com.example.backend.repository.UserRepository;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;

@RestController
@RequestMapping("/api")
@Slf4j
public class PaymentProofController {

    private static final long MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
    private static final Path BASE_STORAGE_DIR = Paths.get("storage", "payment-proofs").toAbsolutePath().normalize();

    private final PaymentProofRepository paymentProofRepository;
    private final UserRepository userRepository;

    public PaymentProofController(PaymentProofRepository paymentProofRepository, UserRepository userRepository) {
        this.paymentProofRepository = paymentProofRepository;
        this.userRepository = userRepository;
    }

    @PostConstruct
    public void initStorage() {
        try {
            Files.createDirectories(BASE_STORAGE_DIR);
            log.info("Initialized payment proof storage directory at: {}", BASE_STORAGE_DIR);
        } catch (IOException e) {
            log.error("Failed to initialize payment proof storage directory: {}", e.getMessage());
        }
    }

    /**
     * Candidate: Upload payment screenshot (append-only)
     */
    @PostMapping(value = "/payments/proofs", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> uploadProof(
            @RequestParam("file") MultipartFile file,
            @RequestParam("paymentDate") String paymentDateStr,
            @RequestParam(value = "amount", required = false) Double amount,
            @RequestParam(value = "transactionRef", required = false) String transactionRef,
            @RequestParam(value = "note", required = false) String note,
            @RequestParam("email") String email) {

        if (email == null || email.trim().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Candidate email is required"));
        }

        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(email.trim());
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("success", false, "message", "Candidate account not found with email: " + email));
        }
        User candidate = userOpt.get();

        if (file == null || file.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Screenshot or receipt file is required"));
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "File size exceeds 5MB limit"));
        }

        // Validate file type with magic bytes
        String detectedMime = detectMimeType(file);
        if (detectedMime == null) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", "Invalid file signature. Only JPEG, PNG, WEBP, or PDF files are allowed"));
        }

        LocalDateTime parsedPaymentDate = parseFlexibleDateTime(paymentDateStr);
        if (parsedPaymentDate == null) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", "Invalid payment date/time format. Please provide a valid timestamp."));
        }

        // Prepare local directory
        String candidateDirId = candidate.getId() != null ? candidate.getId() : "cand-" + UUID.randomUUID().toString().substring(0, 8);
        Path candidateDir = BASE_STORAGE_DIR.resolve(candidateDirId).normalize();

        String ext = extensionForMime(detectedMime);
        String randomSuffix = UUID.randomUUID().toString().replace("-", "").substring(0, 16);
        String filename = System.currentTimeMillis() + "-" + randomSuffix + "." + ext;
        Path targetPath = candidateDir.resolve(filename).normalize();

        try {
            Files.createDirectories(candidateDir);
            file.transferTo(targetPath);
        } catch (IOException e) {
            log.error("Failed writing payment proof file: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("success", false, "message", "Failed saving screenshot to local storage: " + e.getMessage()));
        }

        // Relative path to store in DB
        String relativePath = Paths.get("storage", "payment-proofs", candidateDirId, filename).toString();

        PaymentProof proof = new PaymentProof(
                candidate.getId(),
                candidate.getName(),
                candidate.getEmail(),
                relativePath,
                file.getOriginalFilename() != null ? file.getOriginalFilename() : filename,
                detectedMime,
                file.getSize(),
                parsedPaymentDate,
                amount,
                transactionRef != null && !transactionRef.trim().isBlank() ? transactionRef.trim() : null,
                note != null && !note.trim().isBlank() ? note.trim() : null
        );

        try {
            PaymentProof saved = paymentProofRepository.save(proof);
            return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                    "success", true,
                    "message", "Payment screenshot uploaded successfully",
                    "proof", saved
            ));
        } catch (Exception ex) {
            log.error("Database save failed, cleaning up orphan file: {}", targetPath, ex);
            try {
                Files.deleteIfExists(targetPath);
            } catch (IOException ignore) {}
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("success", false, "message", "Failed to record payment proof: " + ex.getMessage()));
        }
    }

    /**
     * Candidate: Retrieve all my uploaded payment proofs
     */
    @GetMapping("/payments/proofs/my")
    public ResponseEntity<Map<String, Object>> getMyProofs(@RequestParam("email") String email) {
        if (email == null || email.trim().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Email is required"));
        }

        List<PaymentProof> proofs = paymentProofRepository.findByCandidateEmailIgnoreCaseOrderByCreatedAtDesc(email.trim());
        return ResponseEntity.ok(Map.of(
                "success", true,
                "proofs", proofs,
                "totalUploads", proofs.size()
        ));
    }

    /**
     * Secure file preview endpoint
     */
    @GetMapping("/payments/proofs/file/{id}")
    public ResponseEntity<Resource> getProofFile(@PathVariable("id") String id) {
        Optional<PaymentProof> proofOpt = paymentProofRepository.findById(id);
        if (proofOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        PaymentProof proof = proofOpt.get();
        Path absolutePath = Paths.get(proof.getFilePath()).toAbsolutePath().normalize();

        if (!Files.exists(absolutePath) || !Files.isReadable(absolutePath)) {
            log.warn("Payment proof file missing from disk: {}", absolutePath);
            return ResponseEntity.notFound().build();
        }

        Resource resource = new FileSystemResource(absolutePath);
        MediaType mediaType;
        try {
            mediaType = MediaType.parseMediaType(proof.getMimeType());
        } catch (Exception e) {
            mediaType = MediaType.APPLICATION_OCTET_STREAM;
        }

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + proof.getOriginalName() + "\"")
                .body(resource);
    }

    /**
     * Admin: Grouped Candidate Payment Proofs
     * If a candidate uploads 3 times, all 3 appear in one place under their name and email with count badge "3".
     */
    @GetMapping("/admin/payment-proofs")
    public ResponseEntity<Map<String, Object>> getAdminGroupedProofs(
            @RequestParam(value = "status", required = false) String statusFilter,
            @RequestParam(value = "search", required = false) String search) {

        List<PaymentProof> allProofs = paymentProofRepository.findAllByOrderByCreatedAtDesc();

        // Group proofs by candidate email (case-insensitive)
        Map<String, List<PaymentProof>> proofsByEmail = new LinkedHashMap<>();
        for (PaymentProof p : allProofs) {
            String key = p.getCandidateEmail() != null ? p.getCandidateEmail().toLowerCase() : "unknown";
            proofsByEmail.computeIfAbsent(key, k -> new ArrayList<>()).add(p);
        }

        // Fetch registered candidates to enrich metadata
        List<User> allStudents = userRepository.findByRoleIgnoreCaseOrderByCreatedAtDesc("STUDENT");
        Map<String, User> studentMap = new HashMap<>();
        for (User u : allStudents) {
            if (u.getEmail() != null) {
                studentMap.put(u.getEmail().toLowerCase(), u);
            }
        }

        List<Map<String, Object>> candidateGroups = new ArrayList<>();
        long totalUploadsCount = 0;
        long totalPendingCount = 0;
        long totalVerifiedCount = 0;

        for (Map.Entry<String, List<PaymentProof>> entry : proofsByEmail.entrySet()) {
            String email = entry.getKey();
            List<PaymentProof> candidateProofs = entry.getValue();

            // Status filter on proofs
            List<PaymentProof> filteredCandidateProofs = new ArrayList<>();
            for (PaymentProof p : candidateProofs) {
                if (statusFilter == null || statusFilter.isBlank() || "ALL".equalsIgnoreCase(statusFilter)
                        || statusFilter.equalsIgnoreCase(p.getStatus())) {
                    filteredCandidateProofs.add(p);
                }
            }

            if (filteredCandidateProofs.isEmpty() && statusFilter != null && !statusFilter.isBlank() && !"ALL".equalsIgnoreCase(statusFilter)) {
                continue;
            }

            PaymentProof first = candidateProofs.get(0);
            User candidateUser = studentMap.get(email);

            String candidateName = candidateUser != null ? candidateUser.getName() : first.getCandidateName();
            String candidatePhone = candidateUser != null ? candidateUser.getPhone() : "";
            String courseType = candidateUser != null ? candidateUser.getCourseType() : "";
            String candidateId = candidateUser != null ? candidateUser.getId() : first.getCandidateId();

            // Search filter
            if (search != null && !search.trim().isBlank()) {
                String q = search.trim().toLowerCase();
                boolean matchesName = candidateName != null && candidateName.toLowerCase().contains(q);
                boolean matchesEmail = email.contains(q);
                boolean matchesPhone = candidatePhone != null && candidatePhone.toLowerCase().contains(q);
                boolean matchesTxn = candidateProofs.stream().anyMatch(p -> p.getTransactionRef() != null && p.getTransactionRef().toLowerCase().contains(q));
                if (!matchesName && !matchesEmail && !matchesPhone && !matchesTxn) {
                    continue;
                }
            }

            long candidatePending = candidateProofs.stream().filter(p -> "PENDING".equalsIgnoreCase(p.getStatus())).count();
            long candidateVerified = candidateProofs.stream().filter(p -> "VERIFIED".equalsIgnoreCase(p.getStatus())).count();

            totalUploadsCount += candidateProofs.size();
            totalPendingCount += candidatePending;
            totalVerifiedCount += candidateVerified;

            Map<String, Object> group = new LinkedHashMap<>();
            group.put("candidateId", candidateId);
            group.put("name", candidateName);
            group.put("email", email);
            group.put("phone", candidatePhone);
            group.put("courseType", courseType);
            group.put("totalUploads", candidateProofs.size());
            group.put("hasPending", candidatePending > 0);
            group.put("pendingCount", candidatePending);
            group.put("verifiedCount", candidateVerified);
            group.put("latestUploadAt", first.getCreatedAt());
            group.put("proofs", filteredCandidateProofs);

            candidateGroups.add(group);
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("success", true);
        response.put("totalUploads", totalUploadsCount);
        response.put("pendingCount", totalPendingCount);
        response.put("verifiedCount", totalVerifiedCount);
        response.put("candidatesCount", candidateGroups.size());
        response.put("candidateGroups", candidateGroups);

        return ResponseEntity.ok(response);
    }

    /**
     * Admin: Review (Verify or Reject) a payment proof
     */
    @PatchMapping("/admin/payment-proofs/{id}/review")
    public ResponseEntity<Map<String, Object>> reviewProof(
            @PathVariable("id") String id,
            @RequestBody Map<String, Object> body) {

        Optional<PaymentProof> proofOpt = paymentProofRepository.findById(id);
        if (proofOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("success", false, "message", "Payment proof not found with ID: " + id));
        }

        PaymentProof proof = proofOpt.get();
        String status = body.get("status") != null ? body.get("status").toString().toUpperCase() : null;
        if (!"VERIFIED".equals(status) && !"REJECTED".equals(status)) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", "Status must be either VERIFIED or REJECTED"));
        }

        String remark = body.get("adminRemark") != null ? body.get("adminRemark").toString().trim() : null;
        String reviewer = body.get("reviewerEmail") != null ? body.get("reviewerEmail").toString().trim() : "Admin";
        boolean syncUserPayment = Boolean.TRUE.equals(body.get("syncCandidatePayment"));

        proof.setStatus(status);
        proof.setAdminRemark(remark);
        proof.setReviewedBy(reviewer);
        proof.setReviewedAt(LocalDateTime.now());
        proof.setUpdatedAt(LocalDateTime.now());

        PaymentProof updated = paymentProofRepository.save(proof);

        // If verified and requested, sync user paymentVerified flag
        if ("VERIFIED".equals(status) && syncUserPayment && proof.getCandidateEmail() != null) {
            Optional<User> userOpt = userRepository.findByEmailIgnoreCase(proof.getCandidateEmail());
            if (userOpt.isPresent()) {
                User user = userOpt.get();
                user.setPaymentVerified(true);
                if (proof.getAmount() != null && proof.getAmount() > 0) {
                    double currentPaid = user.getAmountPaid() != null ? user.getAmountPaid() : 0.0;
                    user.setAmountPaid(currentPaid + proof.getAmount());
                }
                userRepository.save(user);
                log.info("Synced verified payment for student {}: amountPaid={}", user.getEmail(), user.getAmountPaid());
            }
        }

        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Payment proof marked as " + status,
                "proof", updated
        ));
    }

    private String detectMimeType(MultipartFile file) {
        try (InputStream in = file.getInputStream()) {
            byte[] header = new byte[12];
            int read = in.read(header);
            if (read < 4) return null;

            // JPEG: FF D8 FF
            if ((header[0] & 0xFF) == 0xFF && (header[1] & 0xFF) == 0xD8 && (header[2] & 0xFF) == 0xFF) {
                return "image/jpeg";
            }
            // PNG: 89 50 4E 47 0D 0A 1A 0A
            if (read >= 8 && (header[0] & 0xFF) == 0x89 && header[1] == 0x50 && header[2] == 0x4E && header[3] == 0x47) {
                return "image/png";
            }
            // WEBP: RIFF .... WEBP
            if (read >= 12 && header[0] == 'R' && header[1] == 'I' && header[2] == 'F' && header[3] == 'F'
                    && header[8] == 'W' && header[9] == 'E' && header[10] == 'B' && header[11] == 'P') {
                return "image/webp";
            }
            // PDF: %PDF
            if (header[0] == '%' && header[1] == 'P' && header[2] == 'D' && header[3] == 'F') {
                return "application/pdf";
            }
        } catch (IOException e) {
            log.warn("Failed reading magic bytes: {}", e.getMessage());
        }
        return null;
    }

    private String extensionForMime(String mime) {
        return switch (mime) {
            case "image/jpeg" -> "jpg";
            case "image/png" -> "png";
            case "image/webp" -> "webp";
            case "application/pdf" -> "pdf";
            default -> "bin";
        };
    }

    private LocalDateTime parseFlexibleDateTime(String str) {
        if (str == null || str.isBlank()) return null;
        try {
            // ISO instant with timezone e.g. 2026-11-27T10:30:00.000Z
            Instant instant = Instant.parse(str.trim());
            return LocalDateTime.ofInstant(instant, ZoneId.systemDefault());
        } catch (Exception ignore) {}

        try {
            // Local date time e.g. 2026-11-27T10:30 or 2026-11-27T10:30:00
            return LocalDateTime.parse(str.trim(), DateTimeFormatter.ISO_LOCAL_DATE_TIME);
        } catch (Exception ignore) {}

        try {
            // datetime-local HTML format e.g. yyyy-MM-dd'T'HH:mm
            return LocalDateTime.parse(str.trim(), DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm"));
        } catch (Exception ignore) {}

        return null;
    }
}
