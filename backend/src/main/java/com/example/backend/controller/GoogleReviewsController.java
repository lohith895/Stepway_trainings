package com.example.backend.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

@RestController
public class GoogleReviewsController {

    private static final URI PLACE_DETAILS = URI.create(
            "https://places.googleapis.com/v1/places/ChIJrRG3HK_6NToR0zKaq6FTrbY");

    private final HttpClient client = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(3))
            .build();

    private final String apiKey;

    public GoogleReviewsController(@Value("${STEPWAY_GOOGLE_PLACES_API_KEY:}") String apiKey) {
        this.apiKey = apiKey;
    }

    @GetMapping("/api/reviews/google")
    public ResponseEntity<String> reviews() {
        if (apiKey.isBlank()) {
            return ResponseEntity.status(503).cacheControl(CacheControl.noStore()).build();
        }

        var request = HttpRequest.newBuilder(PLACE_DETAILS)
                .timeout(Duration.ofSeconds(8))
                .header("X-Goog-Api-Key", apiKey)
                .header("X-Goog-FieldMask", "rating,userRatingCount,googleMapsUri,"
                        + "reviews.name,reviews.rating,reviews.text,"
                        + "reviews.relativePublishTimeDescription,"
                        + "reviews.authorAttribution,reviews.googleMapsUri")
                .GET()
                .build();

        try {
            var response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 200) {
                return ResponseEntity.ok()
                        .cacheControl(CacheControl.noStore())
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(response.body());
            }
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
        } catch (IOException exception) {
            // The frontend keeps the Google Maps link available if the request fails.
        }

        return ResponseEntity.status(502).cacheControl(CacheControl.noStore()).build();
    }
}
