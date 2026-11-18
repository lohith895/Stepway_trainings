package com.example.backend.controller;

import com.example.backend.model.DemoPortal;
import com.example.backend.repository.DemoPortalRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/portals")
public class PortalController {

        private static final Logger log = LoggerFactory.getLogger(PortalController.class);

        private final DemoPortalRepository portalRepository;

        public PortalController(DemoPortalRepository portalRepository) {
                this.portalRepository = portalRepository;
        }

        @GetMapping
        public ResponseEntity<List<DemoPortal>> getAllPortals() {
                List<DemoPortal> portals = portalRepository.findAllByOrderByOrderIndexAsc();

                // If empty, return standard portals or seed
                if (portals.isEmpty()) {
                        log.info("No demo portals found in MongoDB. Seeding default portals...");
                        List<DemoPortal> defaults = List.of(
                                        DemoPortal.builder()
                                                        .title("GST demo portal")
                                                        .iconKey("gst")
                                                        .url("https://169.58.11.139/#home")
                                                        .description(
                                                                        "Comprehensive demo portal for Goods & Services Tax filings, invoice matching, and ledger verification.")
                                                        .orderIndex(1)
                                                        .build(),
                                        DemoPortal.builder()
                                                        .title("Income tax demo portal")
                                                        .iconKey("incometax")
                                                        .url("https://eportal.incometax.gov.in/iec/foservices/#/login")
                                                        .description(
                                                                        "Simulation portal for electronic return filing, TDS statements, and tax credit computation.")
                                                        .orderIndex(2)
                                                        .build(),
                                        DemoPortal.builder()
                                                        .title("E-way bill demo portal")
                                                        .iconKey("ewaybill")
                                                        .url("https://ewaybillgst.gov.in/")
                                                        .description(
                                                                        "Real-time logistics, electronic consignment waybill generation, and vehicle tracking verification.")
                                                        .orderIndex(3)
                                                        .build());
                        portals = portalRepository.saveAll(defaults);
                }

                return ResponseEntity.ok(portals);
        }

        @PostMapping
        public ResponseEntity<DemoPortal> createPortal(@RequestBody DemoPortal portal) {
                DemoPortal saved = portalRepository.save(portal);
                log.info("Created demo portal: {}", saved.getTitle());
                return new ResponseEntity<>(saved, HttpStatus.CREATED);
        }
}
