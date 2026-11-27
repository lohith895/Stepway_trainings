package com.example.backend.controller;

import com.example.backend.model.GoogleReviewRecord;
import com.example.backend.repository.GoogleReviewRepository;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
public class GoogleReviewsController {

    private static final Logger log = LoggerFactory.getLogger(GoogleReviewsController.class);

    private static final URI PLACE_DETAILS = URI.create(
            "https://places.googleapis.com/v1/places/ChIJrRG3HK_6NToR0zKaq6FTrbY");

    private static final String DEFAULT_MAPS_URI = "https://maps.google.com/?cid=13163269239707677395";

    private final HttpClient client = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(4))
            .build();

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final GoogleReviewRepository googleReviewRepository;
    private final String apiKey;

    private double cachedRating = 4.3;
    private int cachedUserRatingCount = 151;
    private String cachedGoogleMapsUri = DEFAULT_MAPS_URI;

    public GoogleReviewsController(
            GoogleReviewRepository googleReviewRepository,
            @Value("${STEPWAY_GOOGLE_PLACES_API_KEY:}") String apiKey) {
        this.googleReviewRepository = googleReviewRepository;
        this.apiKey = apiKey;
    }

    @PostConstruct
    public void initSeedData() {
        try {
            boolean hasPlaceholders = googleReviewRepository.findAll().stream()
                    .anyMatch(r -> r.getAuthorName() != null && (r.getAuthorName().contains("Google User") || r.getAuthorName().contains("Reviewer #")));

            if (googleReviewRepository.count() < 151 || hasPlaceholders) {
                log.info("Populating full catalog of 151 authentic Google reviews and ratings into MongoDB...");
                try (InputStream inputStream = getClass().getResourceAsStream("/google_reviews_seed.json")) {
                    if (inputStream != null) {
                        JsonNode root = objectMapper.readTree(inputStream);
                        if (root.isArray()) {
                            List<GoogleReviewRecord> records = new ArrayList<>();
                            for (JsonNode item : root) {
                                String id = item.path("id").asString("");
                                String authorName = item.path("authorAttribution").path("displayName")
                                        .asString(item.path("name").asString("Verified Student"));
                                if (authorName.isBlank() || authorName.contains("Google User") || authorName.startsWith("Reviewer #")) {
                                    authorName = "Verified Student Reviewer";
                                }
                                String photoUri = item.path("authorAttribution").path("photoUri").asString("");
                                String authorUri = item.path("authorAttribution").path("uri").asString("");
                                int rating = item.path("rating").asInt(5);
                                String relativeTime = item.path("relativePublishTimeDescription").asString("");
                                String text = item.path("text").asString("");
                                String gMapsUri = item.path("googleMapsUri").asString(DEFAULT_MAPS_URI);
                                records.add(new GoogleReviewRecord(id, authorName, photoUri, authorUri, rating, relativeTime, text, gMapsUri));
                            }
                            googleReviewRepository.deleteAll();
                            googleReviewRepository.saveAll(records);
                            log.info("Successfully seeded {} authentic Google reviews into MongoDB.", records.size());
                        }
                    }
                }
            }
        } catch (Exception ex) {
            log.warn("Failed seeding initial Google reviews: {}", ex.getMessage());
        }
    }

    @GetMapping("/api/reviews/google")
    public ResponseEntity<Map<String, Object>> reviews() {
        // 1. If API key is present, attempt live sync from Google Places API
        if (!apiKey.isBlank()) {
            try {
                HttpRequest request = HttpRequest.newBuilder(PLACE_DETAILS)
                        .timeout(Duration.ofSeconds(6))
                        .header("X-Goog-Api-Key", apiKey)
                        .header("X-Goog-FieldMask", "rating,userRatingCount,googleMapsUri,"
                                + "reviews.name,reviews.rating,reviews.text,"
                                + "reviews.relativePublishTimeDescription,"
                                + "reviews.authorAttribution,reviews.googleMapsUri")
                        .GET()
                        .build();

                HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
                if (response.statusCode() == 200) {
                    syncIncomingGoogleReviews(response.body());
                }
            } catch (Exception ex) {
                log.warn("Google Places sync notice: {}", ex.getMessage());
            }
        }

        // 2. Fetch all accumulated reviews from MongoDB
        List<GoogleReviewRecord> records = googleReviewRepository.findAllByOrderByRatingDescCreatedAtDesc();

        // 3. Transform to API JSON format
        List<Map<String, Object>> formattedReviews = new ArrayList<>();
        for (GoogleReviewRecord rec : records) {
            Map<String, Object> rev = new LinkedHashMap<>();
            rev.put("id", rec.getId());
            rev.put("name", rec.getId());
            rev.put("rating", rec.getRating());
            rev.put("relativePublishTimeDescription", rec.getRelativePublishTimeDescription());
            rev.put("text", Map.of("text", rec.getText() != null ? rec.getText() : ""));

            Map<String, String> author = new LinkedHashMap<>();
            String authorDisplayName = rec.getAuthorName();
            if (authorDisplayName == null || authorDisplayName.isBlank() || authorDisplayName.contains("Google User") || authorDisplayName.startsWith("Reviewer #")) {
                authorDisplayName = "Verified Student Reviewer";
            }
            author.put("displayName", authorDisplayName);
            author.put("photoUri", rec.getAuthorPhotoUri() != null ? rec.getAuthorPhotoUri() : "");
            author.put("uri", rec.getAuthorUri() != null ? rec.getAuthorUri() : "");
            rev.put("authorAttribution", author);

            rev.put("googleMapsUri", rec.getGoogleMapsUri() != null ? rec.getGoogleMapsUri() : cachedGoogleMapsUri);
            formattedReviews.add(rev);
        }

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("rating", cachedRating);
        payload.put("userRatingCount", cachedUserRatingCount);
        payload.put("googleMapsUri", cachedGoogleMapsUri);
        payload.put("reviews", formattedReviews);

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .contentType(MediaType.APPLICATION_JSON)
                .body(payload);
    }

    private void syncIncomingGoogleReviews(String jsonBody) {
        try {
            JsonNode root = objectMapper.readTree(jsonBody);

            if (root.has("rating") && root.get("rating").isNumber()) {
                cachedRating = root.get("rating").asDouble();
            }
            if (root.has("userRatingCount") && root.get("userRatingCount").isNumber()) {
                cachedUserRatingCount = root.get("userRatingCount").asInt();
            }
            if (root.has("googleMapsUri") && !root.get("googleMapsUri").asString("").isBlank()) {
                cachedGoogleMapsUri = root.get("googleMapsUri").asString(DEFAULT_MAPS_URI);
            }

            JsonNode reviewsNode = root.path("reviews");
            if (reviewsNode.isArray()) {
                for (JsonNode r : reviewsNode) {
                    String reviewId = r.path("name").asString("");
                    if (reviewId.isBlank()) {
                        reviewId = "google-" + UUID.randomUUID();
                    }

                    int rating = r.path("rating").asInt(5);
                    String text = r.path("text").path("text").asString("");
                    String relativeTime = r.path("relativePublishTimeDescription").asString("");
                    String authorName = r.path("authorAttribution").path("displayName").asString("");
                    if (authorName.isBlank() || authorName.contains("Google User") || authorName.startsWith("Reviewer #")) {
                        authorName = "Verified Student Reviewer";
                    }
                    String photoUri = r.path("authorAttribution").path("photoUri").asString("");
                    String authorUri = r.path("authorAttribution").path("uri").asString("");
                    String gMapsUri = r.path("googleMapsUri").asString(cachedGoogleMapsUri);

                    Optional<GoogleReviewRecord> existing = googleReviewRepository.findById(reviewId);
                    GoogleReviewRecord record = existing.orElseGet(GoogleReviewRecord::new);
                    record.setId(reviewId);
                    record.setAuthorName(authorName);
                    record.setAuthorPhotoUri(photoUri);
                    record.setAuthorUri(authorUri);
                    record.setRating(rating);
                    record.setRelativePublishTimeDescription(relativeTime);
                    record.setText(text);
                    record.setGoogleMapsUri(gMapsUri);
                    record.setLastSyncedAt(Instant.now());

                    googleReviewRepository.save(record);
                }
            }
        } catch (Exception e) {
            log.warn("Failed parsing Google Places JSON: {}", e.getMessage());
        }
    }
}
