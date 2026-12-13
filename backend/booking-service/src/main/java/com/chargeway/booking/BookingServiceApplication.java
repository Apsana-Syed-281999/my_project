package com.chargeway.booking;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/** Reservations: checks the vehicle (user-service) and station (station-service), then holds a bay. Port 8083. */
@SpringBootApplication(scanBasePackages = "com.chargeway")
public class BookingServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(BookingServiceApplication.class, args);
    }
}
