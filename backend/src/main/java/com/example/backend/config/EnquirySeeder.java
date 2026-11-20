package com.example.backend.config;

import com.example.backend.model.Enquiry;
import com.example.backend.model.Notification;
import com.example.backend.repository.EnquiryRepository;
import com.example.backend.repository.NotificationRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

@Configuration
@Slf4j
public class EnquirySeeder {

    @Bean
    CommandLineRunner seedEnquiries(
            EnquiryRepository enquiryRepository,
            NotificationRepository notificationRepository,
            TimeSlotCatalog timeSlotCatalog) {
        return args -> {
            if (enquiryRepository.count() > 0) {
                return;
            }
            if (timeSlotCatalog.getAll().isEmpty()) {
                return;
            }

            Instant now = Instant.now();
            LocalDate today = LocalDate.now(TimeSlotCatalog.IST_ZONE);
            String todayStr = today.toString();
            String tomorrowStr = today.plusDays(1).toString();
            String dayAfterStr = today.plusDays(2).toString();
            String yesterdayStr = today.minusDays(1).toString();

            List<Enquiry> list = new ArrayList<>();

            // 1-4: Fresh / Open enquiries
            list.add(makeEnquiry("Ananya Sharma", "9848011223", "ananya.sharma@gmail.com", "online", "new", "open", now.minus(25, ChronoUnit.MINUTES), 1));
            list.add(makeEnquiry("Rohit Verma", "9849022334", "rohit.verma@yahoo.com", "offline", "new", "open", now.minus(2, ChronoUnit.HOURS), 2));
            list.add(makeEnquiry("Sneha Reddy", "9985033445", "sneha.reddy@gmail.com", "online", "new", "open", now.minus(5, ChronoUnit.HOURS), 1));
            list.add(makeEnquiry("Kiran Kumar", "9010044556", "kiran.k@outlook.com", "offline", "moderately_interested", "open", now.minus(1, ChronoUnit.DAYS), 1));

            // 5-6: Past-due follow-ups (stage = "due")
            Enquiry due1 = makeEnquiry("Priya Nair", "9701055667", "priya.nair@gmail.com", "online", "moderately_interested", "due", now.minus(2, ChronoUnit.DAYS), 1);
            due1.setFollowUp(makeFollowUp(yesterdayStr, "10-11", now.minus(18, ChronoUnit.HOURS), now.minus(18, ChronoUnit.HOURS), "sent"));
            due1.getFollowUpHistory().add(new Enquiry.FollowUpHistoryEntry(yesterdayStr, "10-11", "scheduled", "admin@stepway.com", now.minus(2, ChronoUnit.DAYS), "moderately_interested"));
            due1.getFollowUpHistory().add(new Enquiry.FollowUpHistoryEntry(yesterdayStr, "10-11", "reminded", "system", now.minus(18, ChronoUnit.HOURS), "moderately_interested"));
            list.add(due1);

            Enquiry due2 = makeEnquiry("Vikram Joshi", "9866066778", "vikram.joshi@gmail.com", "offline", "new", "due", now.minus(3, ChronoUnit.DAYS), 1);
            due2.setFollowUp(makeFollowUp(yesterdayStr, "16-17", now.minus(12, ChronoUnit.HOURS), now.minus(12, ChronoUnit.HOURS), "sent"));
            due2.getFollowUpHistory().add(new Enquiry.FollowUpHistoryEntry(yesterdayStr, "16-17", "scheduled", "admin@stepway.com", now.minus(3, ChronoUnit.DAYS), "new"));
            due2.getFollowUpHistory().add(new Enquiry.FollowUpHistoryEntry(yesterdayStr, "16-17", "reminded", "system", now.minus(12, ChronoUnit.HOURS), "new"));
            list.add(due2);

            // 7-10: Scheduled follow-ups (today & tomorrow)
            Enquiry sched1 = makeEnquiry("Meera Krishnan", "9440077889", "meera.k@gmail.com", "online", "moderately_interested", "scheduled", now.minus(6, ChronoUnit.HOURS), 1);
            sched1.setFollowUp(makeFollowUp(todayStr, "18-19", now.plus(3, ChronoUnit.HOURS), null, null));
            sched1.getFollowUpHistory().add(new Enquiry.FollowUpHistoryEntry(todayStr, "18-19", "scheduled", "admin@stepway.com", now.minus(4, ChronoUnit.HOURS), "moderately_interested"));
            list.add(sched1);

            Enquiry sched2 = makeEnquiry("Arjun Patel", "9949088990", "arjun.patel@gmail.com", "offline", "moderately_interested", "scheduled", now.minus(1, ChronoUnit.DAYS), 1);
            sched2.setFollowUp(makeFollowUp(tomorrowStr, "10-11", now.plus(20, ChronoUnit.HOURS), null, null));
            sched2.getFollowUpHistory().add(new Enquiry.FollowUpHistoryEntry(tomorrowStr, "10-11", "scheduled", "admin@stepway.com", now.minus(10, ChronoUnit.HOURS), "moderately_interested"));
            list.add(sched2);

            Enquiry sched3 = makeEnquiry("Divya Menon", "9177099001", "divya.menon@gmail.com", "online", "new", "scheduled", now.minus(1, ChronoUnit.DAYS), 1);
            sched3.setFollowUp(makeFollowUp(tomorrowStr, "14-15", now.plus(24, ChronoUnit.HOURS), null, null));
            sched3.getFollowUpHistory().add(new Enquiry.FollowUpHistoryEntry(tomorrowStr, "14-15", "scheduled", "admin@stepway.com", now.minus(8, ChronoUnit.HOURS), "new"));
            list.add(sched3);

            Enquiry sched4 = makeEnquiry("Suresh Babu", "9885100112", "suresh.babu@gmail.com", "offline", "moderately_interested", "scheduled", now.minus(2, ChronoUnit.DAYS), 1);
            sched4.setFollowUp(makeFollowUp(dayAfterStr, "11-12", now.plus(44, ChronoUnit.HOURS), null, null));
            sched4.getFollowUpHistory().add(new Enquiry.FollowUpHistoryEntry(dayAfterStr, "11-12", "scheduled", "admin@stepway.com", now.minus(1, ChronoUnit.DAYS), "moderately_interested"));
            list.add(sched4);

            // 11-15: Closed enquiries (interested & not_interested)
            Enquiry c1 = makeEnquiry("Lakshmi Narayana", "9000111223", "lakshmi.n@gmail.com", "offline", "interested", "closed", now.minus(4, ChronoUnit.DAYS), 1);
            c1.getStatusHistory().add(new Enquiry.StatusHistoryEntry("new", "interested", "admin@stepway.com", now.minus(3, ChronoUnit.DAYS)));
            list.add(c1);

            Enquiry c2 = makeEnquiry("Deepak Rao", "9618222334", "deepak.rao@gmail.com", "online", "interested", "closed", now.minus(5, ChronoUnit.DAYS), 1);
            c2.getStatusHistory().add(new Enquiry.StatusHistoryEntry("new", "moderately_interested", "admin@stepway.com", now.minus(4, ChronoUnit.DAYS)));
            c2.getStatusHistory().add(new Enquiry.StatusHistoryEntry("moderately_interested", "interested", "admin@stepway.com", now.minus(2, ChronoUnit.DAYS)));
            list.add(c2);

            Enquiry c3 = makeEnquiry("Pooja Deshmukh", "9550333445", "pooja.d@gmail.com", "online", "not_interested", "closed", now.minus(6, ChronoUnit.DAYS), 1);
            c3.getStatusHistory().add(new Enquiry.StatusHistoryEntry("new", "not_interested", "admin@stepway.com", now.minus(5, ChronoUnit.DAYS)));
            list.add(c3);

            Enquiry c4 = makeEnquiry("Nikhil Varma", "9391444556", "nikhil.v@gmail.com", "offline", "interested", "closed", now.minus(7, ChronoUnit.DAYS), 1);
            c4.getStatusHistory().add(new Enquiry.StatusHistoryEntry("new", "interested", "admin@stepway.com", now.minus(6, ChronoUnit.DAYS)));
            list.add(c4);

            Enquiry c5 = makeEnquiry("Harika Devi", "9848555667", "harika.devi@gmail.com", "online", "not_interested", "closed", now.minus(8, ChronoUnit.DAYS), 1);
            c5.getStatusHistory().add(new Enquiry.StatusHistoryEntry("new", "not_interested", "admin@stepway.com", now.minus(7, ChronoUnit.DAYS)));
            list.add(c5);

            List<Enquiry> saved = enquiryRepository.saveAll(list);
            notificationRepository.saveAll(List.of(
                    new Notification("NEW_ENQUIRY", saved.get(0).getId(), "New enquiry from Ananya Sharma (+91 9848011223) — Online batch"),
                    new Notification("NEW_ENQUIRY", saved.get(1).getId(), "Repeat enquiry from Rohit Verma (+91 9849022334) — Offline batch (#2)"),
                    new Notification("FOLLOWUP_DUE", saved.get(4).getId(), "Follow-up due now: Priya Nair (+91 9701055667) — 10:00 AM – 11:00 AM")
            ));
            log.info("Seeded {} sample enquiries across all workflow stages.", saved.size());
        };
    }

    private static Enquiry makeEnquiry(String name, String mobile, String email, String batch, String status, String stage, Instant createdAt, int count) {
        Enquiry e = new Enquiry();
        e.setName(name);
        e.setMobile(mobile);
        e.setEmail(email);
        e.setBatch(batch);
        e.setStatus(status);
        e.setStage(stage);
        e.setSubmissionCount(count);
        e.setLastSubmittedAt(createdAt);
        e.setCreatedAt(createdAt);
        e.setUpdatedAt(createdAt);
        e.setSource("website");
        Enquiry.WhatsappAlertInfo wa = new Enquiry.WhatsappAlertInfo();
        wa.setStatus("sent");
        wa.setAttempts(1);
        wa.setLastAttemptAt(createdAt);
        e.setWhatsappAlert(wa);
        return e;
    }

    private static Enquiry.FollowUpInfo makeFollowUp(String date, String slot, Instant startAt, Instant reminderSentAt, String reminderStatus) {
        Enquiry.FollowUpInfo f = new Enquiry.FollowUpInfo();
        f.setDate(date);
        f.setSlot(slot);
        f.setStartAt(startAt);
        f.setReminderSentAt(reminderSentAt);
        f.setReminderStatus(reminderStatus);
        return f;
    }
}
