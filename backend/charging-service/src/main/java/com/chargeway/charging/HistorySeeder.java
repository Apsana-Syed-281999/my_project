package com.chargeway.charging;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

/** Adds a few past sessions for the demo user so charts are not empty on first login. */
@Component
public class HistorySeeder implements CommandLineRunner {
    private final ChargingSessionRepository sessions;
    private final NotificationRepository notifications;
    private final Long demoUserId;

    public HistorySeeder(ChargingSessionRepository sessions, NotificationRepository notifications,
                         @Value("${chargeway.demo-history-user-id:0}") Long demoUserId) {
        this.sessions = sessions;
        this.notifications = notifications;
        this.demoUserId = demoUserId;
    }

    @Override
    public void run(String... args) {
        if (demoUserId == null || demoUserId <= 0 || sessions.countByUserId(demoUserId) > 0) return;
        Instant today = Instant.now().truncatedTo(ChronoUnit.DAYS).plus(18, ChronoUnit.HOURS);
        String car = "Chevrolet Equinox EV";
        sessions.saveAll(List.of(
                ChargingSession.completed(demoUserId, "Riverside Fast Charge", car, 0.42, 105, 18.6, today.minus(12, ChronoUnit.DAYS)),
                ChargingSession.completed(demoUserId, "North Loop EV Hub", car, 0.49, 175, 31.2, today.minus(9, ChronoUnit.DAYS)),
                ChargingSession.completed(demoUserId, "Market Square Charging", "Polestar 2", 0.38, 70, 24.3, today.minus(7, ChronoUnit.DAYS)),
                ChargingSession.completed(demoUserId, "Eastern Market Plug-In", car, 0.29, 35, 12.4, today.minus(5, ChronoUnit.DAYS)),
                ChargingSession.completed(demoUserId, "Midtown Supercharge Plaza", car, 0.45, 175, 27.5, today.minus(3, ChronoUnit.DAYS)),
                ChargingSession.completed(demoUserId, "Riverside Fast Charge", "Polestar 2", 0.42, 105, 20.0, today.minus(1, ChronoUnit.DAYS))
        ));
        notifications.save(new Notification(demoUserId, "INFO", "Welcome to ChargeWay",
                "Find a charger, book a bay and watch your car charge live."));
    }
}
