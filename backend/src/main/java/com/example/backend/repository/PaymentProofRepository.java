package com.example.backend.repository;

import com.example.backend.model.PaymentProof;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface PaymentProofRepository extends MongoRepository<PaymentProof, String> {

    List<PaymentProof> findByCandidateIdOrderByCreatedAtDesc(String candidateId);

    List<PaymentProof> findByCandidateEmailIgnoreCaseOrderByCreatedAtDesc(String candidateEmail);

    List<PaymentProof> findAllByOrderByCreatedAtDesc();

    long countByStatus(String status);
}
