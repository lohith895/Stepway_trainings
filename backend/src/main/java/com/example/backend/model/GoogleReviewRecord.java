package com.example.backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "google_reviews")
public class GoogleReviewRecord {

    @Id
    private String id;
    private String authorName;
    private String authorPhotoUri;
    private String authorUri;
    private Integer rating;
    private String relativePublishTimeDescription;
    private String text;
    private String googleMapsUri;
    private Instant createdAt = Instant.now();
    private Instant lastSyncedAt = Instant.now();

    public GoogleReviewRecord() {}

    public GoogleReviewRecord(String id, String authorName, String authorPhotoUri, String authorUri,
                              Integer rating, String relativePublishTimeDescription, String text,
                              String googleMapsUri) {
        this.id = id;
        this.authorName = authorName;
        this.authorPhotoUri = authorPhotoUri;
        this.authorUri = authorUri;
        this.rating = rating;
        this.relativePublishTimeDescription = relativePublishTimeDescription;
        this.text = text;
        this.googleMapsUri = googleMapsUri;
        this.createdAt = Instant.now();
        this.lastSyncedAt = Instant.now();
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getAuthorName() {
        return authorName;
    }

    public void setAuthorName(String authorName) {
        this.authorName = authorName;
    }

    public String getAuthor() {
        return authorName;
    }

    public void setAuthor(String author) {
        this.authorName = author;
    }

    public String getAuthorPhotoUri() {
        return authorPhotoUri;
    }

    public void setAuthorPhotoUri(String authorPhotoUri) {
        this.authorPhotoUri = authorPhotoUri;
    }

    public String getAuthorUri() {
        return authorUri;
    }

    public void setAuthorUri(String authorUri) {
        this.authorUri = authorUri;
    }

    public Integer getRating() {
        return rating;
    }

    public void setRating(Integer rating) {
        this.rating = rating;
    }

    public String getRelativePublishTimeDescription() {
        return relativePublishTimeDescription;
    }

    public void setRelativePublishTimeDescription(String relativePublishTimeDescription) {
        this.relativePublishTimeDescription = relativePublishTimeDescription;
    }

    public String getText() {
        return text;
    }

    public void setText(String text) {
        this.text = text;
    }

    public String getGoogleMapsUri() {
        return googleMapsUri;
    }

    public void setGoogleMapsUri(String googleMapsUri) {
        this.googleMapsUri = googleMapsUri;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getLastSyncedAt() {
        return lastSyncedAt;
    }

    public void setLastSyncedAt(Instant lastSyncedAt) {
        this.lastSyncedAt = lastSyncedAt;
    }
}
