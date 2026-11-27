package com.example.backend.repository;

import com.example.backend.model.GoogleReviewRecord;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface GoogleReviewRepository extends MongoRepository<GoogleReviewRecord, String> {
    List<GoogleReviewRecord> findAllByOrderByRatingDescCreatedAtDesc();
}
