package com.example.backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "demo_portals")
public class DemoPortal {

    @Id
    private String id;
    private String title;
    private String iconKey; // "gst", "incometax", "ewaybill"
    private String url;
    private String description;
    private int orderIndex;

    public DemoPortal() {
    }

    public DemoPortal(String id, String title, String iconKey, String url, String description, int orderIndex) {
        this.id = id;
        this.title = title;
        this.iconKey = iconKey;
        this.url = url;
        this.description = description;
        this.orderIndex = orderIndex;
    }

    public static Builder builder() {
        return new Builder();
    }

    public static class Builder {
        private String id;
        private String title;
        private String iconKey;
        private String url;
        private String description;
        private int orderIndex;

        public Builder id(String id) { this.id = id; return this; }
        public Builder title(String title) { this.title = title; return this; }
        public Builder iconKey(String iconKey) { this.iconKey = iconKey; return this; }
        public Builder url(String url) { this.url = url; return this; }
        public Builder description(String description) { this.description = description; return this; }
        public Builder orderIndex(int orderIndex) { this.orderIndex = orderIndex; return this; }

        public DemoPortal build() {
            return new DemoPortal(id, title, iconKey, url, description, orderIndex);
        }
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getIconKey() { return iconKey; }
    public void setIconKey(String iconKey) { this.iconKey = iconKey; }
    public String getUrl() { return url; }
    public void setUrl(String url) { this.url = url; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public int getOrderIndex() { return orderIndex; }
    public void setOrderIndex(int orderIndex) { this.orderIndex = orderIndex; }
}
