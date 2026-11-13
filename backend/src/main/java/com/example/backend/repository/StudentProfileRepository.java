package com.example.backend.repository;

import com.example.backend.model.StudentProfile;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface StudentProfileRepository extends MongoRepository<StudentProfile, String> {
    Optional<StudentProfile> findByEmailIgnoreCase(String email);
    Optional<StudentProfile> findFirstByOrderByIdAsc();
    boolean existsByEmailIgnoreCase(String email);
    void deleteByEmailIgnoreCase(String email);
}
