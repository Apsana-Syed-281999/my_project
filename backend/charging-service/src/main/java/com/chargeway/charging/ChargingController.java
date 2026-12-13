package com.chargeway.charging;

import com.chargeway.common.ApiException;
import com.chargeway.common.AuthInterceptor;
import com.chargeway.common.AuthUser;
import com.chargeway.common.ServiceClient;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ChargingController {
    private static final Logger log = LoggerFactory.getLogger(ChargingController.class);
    /** Rough CO2 avoided per kWh vs. a petrol car (3.5 mi/kWh, ~0.3 kg saved per mile). */
    private static final double CO2_KG_PER_KWH = 1.05;

    private final ChargingSessionRepository sessions;
    private final NotificationRepository notifications;
    private final ServiceClient client;
    private final String bookingUrl;
    private final int speed;

    public ChargingController(ChargingSessionRepository sessions, NotificationRepository notifications, ServiceClient client,
                              @Value("${chargeway.services.booking-url}") String bookingUrl,
                              @Value("${chargeway.simulation.speed:30}") int speed) {
        this.sessions = sessions;
        this.notifications = notifications;
        this.client = client;
        this.bookingUrl = bookingUrl;
        this.speed = Math.max(1, speed);
    }

    // ----- sessions -----

    @GetMapping("/sessions")
    public List<ChargingSession> mySessions(@RequestAttribute(AuthInterceptor.USER) AuthUser auth,
                                            @RequestHeader(HttpHeaders.AUTHORIZATION) String authorization) {
        finishIfDone(auth, authorization);
        return sessions.findByUserIdOrderByStartedAtDesc(auth.id());
    }

    /** The session that is charging right now, or 204 No Content if none. */
    @GetMapping("/sessions/active")
    public org.springframework.http.ResponseEntity<ChargingSession> active(@RequestAttribute(AuthInterceptor.USER) AuthUser auth,
                                                                           @RequestHeader(HttpHeaders.AUTHORIZATION) String authorization) {
        finishIfDone(auth, authorization);
        return sessions.findFirstByUserIdAndStatus(auth.id(), ChargingSession.CHARGING)
                .map(org.springframework.http.ResponseEntity::ok)
                .orElseGet(() -> org.springframework.http.ResponseEntity.noContent().build());
    }

    @PostMapping("/sessions/start")
    @ResponseStatus(HttpStatus.CREATED)
    public ChargingSession start(@RequestAttribute(AuthInterceptor.USER) AuthUser auth,
                                 @RequestHeader(HttpHeaders.AUTHORIZATION) String authorization,
                                 @Valid @RequestBody StartRequest request) {
        finishIfDone(auth, authorization);
        if (sessions.findFirstByUserIdAndStatus(auth.id(), ChargingSession.CHARGING).isPresent()) {
            throw ApiException.conflict("You already have a charging session running. Stop it first.");
        }
        BookingInfo booking = client.get("booking service", bookingUrl + "/api/bookings/" + request.bookingId(), authorization, BookingInfo.class);
        if (!"BOOKED".equals(booking.status())) {
            throw ApiException.badRequest("This booking is " + booking.status().toLowerCase() + " and cannot be started");
        }
        if (booking.endsAt() != null && booking.endsAt().isBefore(Instant.now())) {
            throw ApiException.badRequest("This booking has already ended. Please make a new one.");
        }

        client.patch("booking service", bookingUrl + "/api/bookings/" + booking.id() + "/status", authorization,
                Map.of("status", "CHARGING"), Object.class);

        double averagePower = booking.powerKw() * 0.7;
        ChargingSession session = sessions.save(new ChargingSession(auth.id(), booking.id(), booking.reference(),
                booking.stationName(), booking.vehicleLabel(), booking.pricePerKwh(), averagePower,
                Math.max(1, booking.estimatedKwh()), speed));
        notify(auth.id(), "STARTED", "Charging started",
                booking.vehicleLabel() + " is charging at " + booking.stationName() + ".");
        return session;
    }

    @PostMapping("/sessions/{id}/stop")
    public ChargingSession stop(@RequestAttribute(AuthInterceptor.USER) AuthUser auth,
                                @RequestHeader(HttpHeaders.AUTHORIZATION) String authorization,
                                @PathVariable Long id) {
        ChargingSession session = sessions.findByIdAndUserId(id, auth.id())
                .orElseThrow(() -> ApiException.notFound("Charging session not found"));
        if (!ChargingSession.CHARGING.equals(session.getStatus())) {
            throw ApiException.badRequest("This session has already finished");
        }
        return complete(session, authorization);
    }

    @GetMapping("/sessions/stats")
    public Map<String, Object> stats(@RequestAttribute(AuthInterceptor.USER) AuthUser auth) {
        List<ChargingSession> done = sessions.findByUserIdOrderByStartedAtDesc(auth.id()).stream()
                .filter(s -> ChargingSession.COMPLETED.equals(s.getStatus())).toList();
        double kwh = done.stream().mapToDouble(ChargingSession::getEnergyKwh).sum();
        double cost = done.stream().mapToDouble(ChargingSession::getCost).sum();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("sessions", done.size());
        body.put("energyKwh", round(kwh));
        body.put("spent", round(cost));
        body.put("co2SavedKg", round(kwh * CO2_KG_PER_KWH));
        body.put("averageCostPerKwh", kwh > 0 ? round(cost / kwh) : 0);
        return body;
    }

    // ----- notifications -----

    @GetMapping("/notifications")
    public List<Notification> myNotifications(@RequestAttribute(AuthInterceptor.USER) AuthUser auth) {
        return notifications.findTop30ByUserIdOrderByCreatedAtDesc(auth.id());
    }

    @PostMapping("/notifications/read-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markAllRead(@RequestAttribute(AuthInterceptor.USER) AuthUser auth) {
        List<Notification> unread = notifications.findByUserIdAndReadFalse(auth.id());
        unread.forEach(Notification::markRead);
        notifications.saveAll(unread);
    }

    // ----- helpers -----

    /** Sessions stop by themselves once the target energy is reached. */
    private void finishIfDone(AuthUser auth, String authorization) {
        sessions.findFirstByUserIdAndStatus(auth.id(), ChargingSession.CHARGING)
                .filter(s -> s.isTargetReached(Instant.now()))
                .ifPresent(s -> complete(s, authorization));
    }

    private ChargingSession complete(ChargingSession session, String authorization) {
        Instant now = Instant.now();
        session.finish(session.energyAt(now), now);
        ChargingSession saved = sessions.save(session);
        if (session.getBookingId() != null) {
            try {
                client.patch("booking service", bookingUrl + "/api/bookings/" + session.getBookingId() + "/status",
                        authorization, Map.of("status", "COMPLETED"), Object.class);
            } catch (ApiException e) {
                log.warn("Session {} finished but booking {} was not updated: {}", session.getId(), session.getBookingId(), e.getMessage());
            }
        }
        notify(session.getUserId(), "COMPLETED", "Charging complete",
                String.format("%.1f kWh delivered at %s · $%.2f", saved.getEnergyKwh(), saved.getStationName(), saved.getCost()));
        return saved;
    }

    private void notify(Long userId, String type, String title, String message) {
        notifications.save(new Notification(userId, type, title, message));
    }

    private static double round(double value) {
        return Math.round(value * 100) / 100.0;
    }

    public record StartRequest(@NotNull(message = "Please choose a booking") Long bookingId) {
    }
}
