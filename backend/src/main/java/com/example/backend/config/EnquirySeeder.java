package com.example.backend.config;

import com.example.backend.service.EnquiryService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@Slf4j
public class EnquirySeeder {

    @Bean
    CommandLineRunner purgeDummyEnquiriesOnStartup(EnquiryService enquiryService) {
        return args -> {
            try {
                int purged = enquiryService.purgeDummyEnquiries();
                if (purged > 0) {
                    log.info("Startup cleanup: Purged {} legacy dummy enquiries from the database.", purged);
                }
            } catch (Exception ex) {
                log.warn("Failed checking/purging dummy enquiries: {}", ex.getMessage());
            }
        };
    }
}
