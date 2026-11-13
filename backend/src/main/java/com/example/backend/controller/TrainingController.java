package com.example.backend.controller;

import com.example.backend.dto.EmailRequest;
import com.example.backend.dto.EnrollmentRequest;
import com.example.backend.model.Enrollment;
import com.example.backend.model.Training;
import com.example.backend.repository.EnrollmentRepository;
import com.example.backend.repository.TrainingRepository;
import com.example.backend.service.EmailService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/trainings")
public class TrainingController {

    private final TrainingRepository trainingRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final EmailService emailService;

    public TrainingController(
            TrainingRepository trainingRepository,
            EnrollmentRepository enrollmentRepository,
            EmailService emailService
    ) {
        this.trainingRepository = trainingRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.emailService = emailService;
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> healthCheck() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "service", "Stepway Trainings Backend API",
                "timestamp", LocalDateTime.now().toString()
        ));
    }

    @GetMapping
    public ResponseEntity<List<Training>> getAllTrainings(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String search
    ) {
        List<Training> list = trainingRepository.findAll();

        if (category != null && !category.equalsIgnoreCase("All") && !category.isBlank()) {
            list = list.stream()
                    .filter(t -> t.getCategory() != null && t.getCategory().equalsIgnoreCase(category))
                    .toList();
        }

        if (search != null && !search.isBlank()) {
            String q = search.toLowerCase();
            list = list.stream()
                    .filter(t -> (t.getTitle() != null && t.getTitle().toLowerCase().contains(q)) ||
                                 (t.getDescription() != null && t.getDescription().toLowerCase().contains(q)) ||
                                 (t.getInstructor() != null && t.getInstructor().toLowerCase().contains(q)))
                    .toList();
        }

        return ResponseEntity.ok(list);
    }

    @PostMapping
    public ResponseEntity<Training> createTraining(@RequestBody Training training) {
        if (training.getCreatedAt() == null) {
            training.setCreatedAt(LocalDateTime.now());
        }
        Training saved = trainingRepository.save(training);
        return new ResponseEntity<>(saved, HttpStatus.CREATED);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Training> getTrainingById(@PathVariable String id) {
        return trainingRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTraining(@PathVariable String id) {
        trainingRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/enroll")
    public ResponseEntity<Map<String, Object>> enrollStudent(@RequestBody EnrollmentRequest request) {
        Training training = trainingRepository.findById(request.getTrainingId())
                .orElseThrow(() -> new IllegalArgumentException("Training course not found with id: " + request.getTrainingId()));

        Enrollment enrollment = Enrollment.builder()
                .studentName(request.getStudentName())
                .studentEmail(request.getStudentEmail())
                .studentPhone(request.getStudentPhone())
                .trainingId(training.getId())
                .trainingTitle(training.getTitle())
                .amountPaid(training.getPrice())
                .status("CONFIRMED")
                .enrolledAt(LocalDateTime.now())
                .build();

        Enrollment saved = enrollmentRepository.save(enrollment);

        // Send confirmation email asynchronously
        emailService.sendEnrollmentConfirmation(saved, training);

        return new ResponseEntity<>(Map.of(
                "message", "Enrollment completed successfully!",
                "enrollmentId", saved.getId(),
                "trainingTitle", saved.getTrainingTitle()
        ), HttpStatus.CREATED);
    }

    @GetMapping("/enrollments")
    public ResponseEntity<List<Enrollment>> getAllEnrollments() {
        return ResponseEntity.ok(enrollmentRepository.findAll());
    }

    @PostMapping("/send-email")
    public ResponseEntity<Map<String, String>> sendEmailNotification(@RequestBody EmailRequest emailRequest) {
        emailService.sendSimpleEmail(
                emailRequest.getTo(),
                emailRequest.getSubject(),
                "Hello " + emailRequest.getSenderName() + ",\n\n" + emailRequest.getMessage()
        );
        return ResponseEntity.ok(Map.of("message", "Email notification processed successfully!"));
    }
}
