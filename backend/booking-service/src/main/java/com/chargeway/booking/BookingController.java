package com.chargeway.booking;

import com.chargeway.booking.RemoteModels.BayChange;
import com.chargeway.booking.RemoteModels.StationInfo;
import com.chargeway.booking.RemoteModels.VehicleInfo;
import com.chargeway.common.ApiException;
import com.chargeway.common.AuthInterceptor;
import com.chargeway.common.AuthUser;
import com.chargeway.common.ServiceClient;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.EnumSet;
import java.util.List;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {
    private static final Logger log = LoggerFactory.getLogger(BookingController.class);
    private static final String CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final BookingRepository bookings;
    private final ServiceClient client;
    private final String userUrl;
    private final String stationUrl;

    public BookingController(BookingRepository bookings, ServiceClient client,
                             @Value("${chargeway.services.user-url}") String userUrl,
                             @Value("${chargeway.services.station-url}") String stationUrl) {
        this.bookings = bookings;
        this.client = client;
        this.userUrl = userUrl;
        this.stationUrl = stationUrl;
    }

    @GetMapping
    public List<Booking> myBookings(@RequestAttribute(AuthInterceptor.USER) AuthUser auth) {
        return bookings.findByUserIdOrderByStartsAtDesc(auth.id());
    }

    @GetMapping("/{id}")
    public Booking get(@RequestAttribute(AuthInterceptor.USER) AuthUser auth, @PathVariable Long id) {
        return bookings.findByIdAndUserId(id, auth.id()).orElseThrow(() -> ApiException.notFound("Booking not found"));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Booking create(@RequestAttribute(AuthInterceptor.USER) AuthUser auth,
                          @RequestHeader(HttpHeaders.AUTHORIZATION) String authorization,
                          @Valid @RequestBody BookingRequest request) {
        Instant now = Instant.now();
        if (request.startsAt().isBefore(now.minus(Duration.ofMinutes(5)))) {
            throw ApiException.badRequest("Please pick a start time in the future");
        }
        if (request.startsAt().isAfter(now.plus(Duration.ofDays(14)))) {
            throw ApiException.badRequest("Bookings can be made up to 14 days ahead");
        }

        // 1. Ask the other services for the vehicle and station details.
        VehicleInfo vehicle = client.get("user service", userUrl + "/api/vehicles/" + request.vehicleId(), authorization, VehicleInfo.class);
        StationInfo station = client.get("station service", stationUrl + "/api/stations/" + request.stationId(), authorization, StationInfo.class);

        // 2. The same vehicle cannot have two overlapping bookings.
        Instant end = request.startsAt().plusSeconds(request.durationMinutes() * 60L);
        boolean overlaps = bookings.findByVehicleIdAndStatusIn(vehicle.id(), EnumSet.of(BookingStatus.BOOKED, BookingStatus.CHARGING))
                .stream().anyMatch(b -> b.getStartsAt().isBefore(end) && b.getEndsAt().isAfter(request.startsAt()));
        if (overlaps) {
            throw ApiException.conflict("Your " + vehicle.make() + " " + vehicle.model() + " already has a booking at that time");
        }

        // 3. Hold a bay at the station (fails with a clear message if it is full).
        client.patch("station service", stationUrl + "/api/stations/" + station.id() + "/bays", authorization, new BayChange(-1), StationInfo.class);

        // 4. Estimate energy: chargers average ~70% of peak power; stop at 80% of the battery.
        double kwh = Math.min(vehicle.batteryKwh() * 0.8, station.powerKw() * 0.7 * request.durationMinutes() / 60.0);
        kwh = Math.round(kwh * 10) / 10.0;
        double cost = Math.round(kwh * station.pricePerKwh() * 100) / 100.0;

        try {
            return bookings.save(new Booking(newReference(), auth.id(), vehicle.id(), station.id(), station.name(),
                    station.address(), vehicle.make() + " " + vehicle.model(), station.connectorType(), station.powerKw(),
                    station.pricePerKwh(), request.startsAt(), request.durationMinutes(), kwh, cost));
        } catch (RuntimeException e) {
            releaseBay(station.id(), authorization); // undo step 3 if saving failed
            throw e;
        }
    }

    @PostMapping("/{id}/cancel")
    public Booking cancel(@RequestAttribute(AuthInterceptor.USER) AuthUser auth,
                          @RequestHeader(HttpHeaders.AUTHORIZATION) String authorization,
                          @PathVariable Long id) {
        Booking booking = get(auth, id);
        if (booking.getStatus() != BookingStatus.BOOKED) {
            throw ApiException.badRequest("Only upcoming bookings can be cancelled");
        }
        return changeStatus(booking, BookingStatus.CANCELLED, authorization);
    }

    /** Called by the charging service when a session starts (CHARGING) or ends (COMPLETED). */
    @PatchMapping("/{id}/status")
    public Booking updateStatus(@RequestAttribute(AuthInterceptor.USER) AuthUser auth,
                                @RequestHeader(HttpHeaders.AUTHORIZATION) String authorization,
                                @PathVariable Long id, @Valid @RequestBody StatusRequest request) {
        Booking booking = get(auth, id);
        BookingStatus next = request.status();
        boolean allowed = (booking.getStatus() == BookingStatus.BOOKED && next == BookingStatus.CHARGING)
                || (booking.getStatus() == BookingStatus.CHARGING && next == BookingStatus.COMPLETED);
        if (!allowed) {
            throw ApiException.badRequest("This booking is " + booking.getStatus().name().toLowerCase() + " and cannot change to " + next.name().toLowerCase());
        }
        return changeStatus(booking, next, authorization);
    }

    private Booking changeStatus(Booking booking, BookingStatus next, String authorization) {
        boolean releases = booking.getStatus().holdsBay() && !next.holdsBay();
        booking.setStatus(next);
        Booking saved = bookings.save(booking);
        if (releases) releaseBay(booking.getStationId(), authorization);
        return saved;
    }

    private void releaseBay(Long stationId, String authorization) {
        try {
            client.patch("station service", stationUrl + "/api/stations/" + stationId + "/bays", authorization, new BayChange(1), Object.class);
        } catch (ApiException e) {
            log.warn("Could not release bay at station {}: {}", stationId, e.getMessage());
        }
    }

    private String newReference() {
        String code;
        do {
            StringBuilder sb = new StringBuilder("CW-");
            for (int i = 0; i < 6; i++) sb.append(CODE_CHARS.charAt(RANDOM.nextInt(CODE_CHARS.length())));
            code = sb.toString();
        } while (bookings.existsByReference(code));
        return code;
    }

    public record BookingRequest(
            @NotNull(message = "Please choose a vehicle") Long vehicleId,
            @NotNull(message = "Please choose a station") Long stationId,
            @NotNull(message = "Please choose a start time") Instant startsAt,
            @Min(value = 15, message = "Bookings must be at least 15 minutes")
            @Max(value = 240, message = "Bookings can be at most 4 hours") int durationMinutes) {
    }

    public record StatusRequest(@NotNull BookingStatus status) {
    }
}
