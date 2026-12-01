package com.dpl.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/health")
public class HealthCheckController {

    @GetMapping
    public ResponseEntity<Map<String, Object>> getHealthStatus() {
        Map<String, Object> status = new HashMap<>();
        status.put("status", "UP");
        status.put("application", "CricAuction – Cricket League Management System");
        status.put("tagline", "Real-Time Cricket Auctions. Smart Squads. Fantasy Glory.");
        status.put("version", "1.0.0-SNAPSHOT");
        status.put("timestamp", Instant.now().toString());
        status.put("leagueSize", 4);
        status.put("squadLimits", Map.of("min", 18, "max", 25));
        status.put("auctionTimerSeconds", 20);
        return ResponseEntity.ok(status);
    }
}
