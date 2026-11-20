package com.example.backend.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class EnquirySeeder {

    @Bean
    CommandLineRunner seedEnquiries() {
        return args -> {
            // Automatic seeding disabled - enquiries database starts fresh for live submissions
        };
    }
}
