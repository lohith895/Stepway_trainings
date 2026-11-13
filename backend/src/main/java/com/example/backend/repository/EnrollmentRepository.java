package com.example.backend.repository;

import com.example.backend.model.Enrollment;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface EnrollmentRepository extends MongoRepository<Enrollment, String> {
    List<Enrollment> findByStudentEmailIgnoreCase(String studentEmail);
    List<Enrollment> findByTrainingId(String trainingId);
    void deleteByStudentEmailIgnoreCase(String studentEmail);
}
