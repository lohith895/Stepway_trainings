package com.example.backend.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;

@Service
@Slf4j
public class AdminAlertStreamService {

    private final List<SseEmitter> adminEmitters = new CopyOnWriteArrayList<>();

    public SseEmitter registerAdminStream() {
        SseEmitter emitter = new SseEmitter(0L);
        adminEmitters.add(emitter);
        emitter.onCompletion(() -> adminEmitters.remove(emitter));
        emitter.onTimeout(() -> adminEmitters.remove(emitter));
        emitter.onError((e) -> adminEmitters.remove(emitter));
        try {
            emitter.send(SseEmitter.event().name("connected").data(Map.of("ok", true)));
        } catch (IOException e) {
            adminEmitters.remove(emitter);
        }
        return emitter;
    }

    public void emitToAdmins(String eventName, Object payload) {
        for (SseEmitter emitter : adminEmitters) {
            try {
                emitter.send(SseEmitter.event().name(eventName).data(payload));
            } catch (Exception e) {
                adminEmitters.remove(emitter);
            }
        }
    }
}
