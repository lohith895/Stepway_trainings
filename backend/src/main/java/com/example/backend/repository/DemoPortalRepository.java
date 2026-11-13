package com.example.backend.repository;

import com.example.backend.model.DemoPortal;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface DemoPortalRepository extends MongoRepository<DemoPortal, String> {
    List<DemoPortal> findAllByOrderByOrderIndexAsc();
}

