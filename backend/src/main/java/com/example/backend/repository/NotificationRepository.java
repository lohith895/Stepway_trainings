package com.example.backend.repository;

import com.example.backend.model.Notification;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface NotificationRepository extends MongoRepository<Notification, String> {
    List<Notification> findTop30ByOrderByCreatedAtDesc();
    long countByTypeAndReadFalse(String type);
    long countByReadFalse();
    List<Notification> findByReadFalse();
    void deleteByEnquiryId(String enquiryId);
    void deleteByEnquiryIdIn(List<String> enquiryIds);
}
