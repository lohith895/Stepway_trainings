package com.example.backend.repository;

import com.example.backend.model.Training;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface TrainingRepository extends MongoRepository<Training, String> {
    List<Training> findByCategoryIgnoreCase(String category);
}

