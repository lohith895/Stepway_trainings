package com.example.backend.model;

import java.time.LocalDateTime;

public class IpHistoryRecord {
    private String ip;
    private LocalDateTime timestamp;
    private String source; // "REGISTRATION", "LOGIN", "NETWORK_CHANGE", "PERIODIC_CHECK"

    public IpHistoryRecord() {
    }

    public IpHistoryRecord(String ip, LocalDateTime timestamp, String source) {
        this.ip = ip;
        this.timestamp = timestamp;
        this.source = source;
    }

    public String getIp() {
        return ip;
    }

    public void setIp(String ip) {
        this.ip = ip;
    }

    public LocalDateTime getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(LocalDateTime timestamp) {
        this.timestamp = timestamp;
    }

    public String getSource() {
        return source;
    }

    public void setSource(String source) {
        this.source = source;
    }
}

