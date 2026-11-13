package com.example.backend.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VerificationActivityLog {
    private String id;
    private String action;
    private String actor;
    private LocalDateTime timestamp;
    private String details;
    private String type; // "INFO", "WARNING", "SUCCESS", "AUTOMATION", "RESUBMISSION"
}

