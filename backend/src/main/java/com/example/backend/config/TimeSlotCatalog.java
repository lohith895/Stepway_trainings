package com.example.backend.config;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Component
@Slf4j
public class TimeSlotCatalog {

    public static final ZoneId IST_ZONE = ZoneId.of("Asia/Kolkata");
    public static final DateTimeFormatter DISPLAY_DATE_FMT = DateTimeFormatter.ofPattern("d MMM yyyy");
    public static final DateTimeFormatter DISPLAY_DATETIME_FMT = DateTimeFormatter.ofPattern("d MMM yyyy, h:mm a");

    public record TimeSlot(String key, String label, String start) {
    }

    private final ObjectMapper objectMapper = new ObjectMapper();
    private List<TimeSlot> slots = List.of();
    private Map<String, TimeSlot> byKey = Map.of();

    @PostConstruct
    public void load() {
        List<TimeSlot> loaded = readFromFilesystem()
                .or(this::readFromClasspath)
                .orElseThrow(() -> new IllegalStateException("Unable to load shared/timeSlots.json"));
        this.slots = List.copyOf(loaded);
        Map<String, TimeSlot> map = new LinkedHashMap<>();
        for (TimeSlot slot : loaded) {
            map.put(slot.key(), slot);
        }
        this.byKey = Collections.unmodifiableMap(map);
        log.info("Loaded {} follow-up time slots from shared/timeSlots.json", this.slots.size());
    }

    private Optional<List<TimeSlot>> readFromFilesystem() {
        List<Path> candidates = List.of(
                Path.of("shared/timeSlots.json"),
                Path.of("../shared/timeSlots.json")
        );
        for (Path path : candidates) {
            if (Files.isRegularFile(path)) {
                try (InputStream in = Files.newInputStream(path)) {
                    return Optional.of(objectMapper.readValue(in, new TypeReference<>() {}));
                } catch (IOException e) {
                    log.warn("Failed reading {}: {}", path, e.getMessage());
                }
            }
        }
        return Optional.empty();
    }

    private Optional<List<TimeSlot>> readFromClasspath() {
        ClassPathResource res = new ClassPathResource("shared/timeSlots.json");
        if (!res.exists()) {
            return Optional.empty();
        }
        try (InputStream in = res.getInputStream()) {
            return Optional.of(objectMapper.readValue(in, new TypeReference<>() {}));
        } catch (IOException e) {
            log.warn("Failed reading classpath shared/timeSlots.json: {}", e.getMessage());
            return Optional.empty();
        }
    }

    public List<TimeSlot> getAll() {
        return slots;
    }

    public Optional<TimeSlot> findByKey(String key) {
        if (key == null) return Optional.empty();
        return Optional.ofNullable(byKey.get(key.trim()));
    }

    public Instant computeStartAtUtc(String dateStr, String slotKey, Integer testOffsetMin) {
        TimeSlot slot = findByKey(slotKey)
                .orElseThrow(() -> new IllegalArgumentException("Invalid time slot key: " + slotKey));
        LocalDate date = LocalDate.parse(dateStr.trim());
        LocalDate todayIst = LocalDate.now(IST_ZONE);

        if (testOffsetMin != null && testOffsetMin > 0 && date.equals(todayIst)) {
            return Instant.now().plusSeconds(testOffsetMin * 60L);
        }

        LocalTime startTime = LocalTime.parse(slot.start());
        ZonedDateTime zoned = ZonedDateTime.of(date, startTime, IST_ZONE);
        return zoned.toInstant();
    }

    public static String formatDateIst(String yyyyMmDd) {
        if (yyyyMmDd == null || yyyyMmDd.isBlank()) return "";
        return LocalDate.parse(yyyyMmDd.trim()).format(DISPLAY_DATE_FMT);
    }

    public static String formatInstantIst(Instant instant) {
        if (instant == null) return "";
        return instant.atZone(IST_ZONE).format(DISPLAY_DATETIME_FMT);
    }
}
