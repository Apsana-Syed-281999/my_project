package com.chargeway.charging;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/** Live (simulated) charging sessions, history stats and notifications. Port 8084. */
@SpringBootApplication(scanBasePackages = "com.chargeway")
public class ChargingServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(ChargingServiceApplication.class, args);
    }
}
