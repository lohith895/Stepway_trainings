package com.example.backend.model;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Data
@Document(collection = "mail_settings")
public class MailSettings {

    @Id
    private String id = "default";

    private String host = "smtp.gmail.com";
    private Integer port = 587;
    private String username = "";
    private String password = "";
    private String fromAddress = "";
    private String fromName = "Stepway Trainings";
    private LocalDateTime updatedAt;
}

