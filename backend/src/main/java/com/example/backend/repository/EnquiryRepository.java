package com.example.backend.repository;

import com.example.backend.model.Enquiry;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.time.Instant;
import java.util.Optional;

public interface EnquiryRepository extends MongoRepository<Enquiry, String> {
    Optional<Enquiry> findFirstByMobileAndLastSubmittedAtAfterOrderByLastSubmittedAtDesc(String mobile, Instant after);
    long countByStage(String stage);
}
