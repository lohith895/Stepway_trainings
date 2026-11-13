package com.example.backend.repository;

import com.example.backend.model.MailSettings;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface MailSettingsRepository extends MongoRepository<MailSettings, String> {
}

