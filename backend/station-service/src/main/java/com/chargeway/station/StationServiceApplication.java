package com.chargeway.station;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/** Charging station catalog and live bay availability. Runs on port 8082. */
@SpringBootApplication(scanBasePackages = "com.chargeway")
public class StationServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(StationServiceApplication.class, args);
    }
}
