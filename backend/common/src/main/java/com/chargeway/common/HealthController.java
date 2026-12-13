package com.chargeway.common;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.sql.DataSource;
import java.sql.Connection;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/** Simple status check used by the "System status" card in the UI. Path comes from chargeway.health-path. */
@RestController
public class HealthController {
    private final DataSource dataSource;
    private final String serviceName;

    public HealthController(DataSource dataSource, @Value("${spring.application.name}") String serviceName) {
        this.dataSource = dataSource;
        this.serviceName = serviceName;
    }

    @GetMapping("${chargeway.health-path}")
    public ResponseEntity<Map<String, Object>> health() {
        boolean dbUp;
        try (Connection connection = dataSource.getConnection()) {
            dbUp = connection.isValid(2);
        } catch (Exception e) {
            dbUp = false;
        }
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("service", serviceName);
        body.put("status", dbUp ? "UP" : "DEGRADED");
        body.put("database", dbUp ? "UP" : "DOWN");
        body.put("time", Instant.now());
        return ResponseEntity.status(dbUp ? 200 : 503).body(body);
    }
}
