package com.example.backend.repository;

import com.example.backend.model.VerificationApplication;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface VerificationApplicationRepository extends MongoRepository<VerificationApplication, String> {
    Optional<VerificationApplication> findByApplicationId(String applicationId);
    List<VerificationApplication> findByStatus(String status);
    List<VerificationApplication> findAllByOrderBySubmissionDateDesc();
    void deleteByEmailIgnoreCase(String email);
}
