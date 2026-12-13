package com.chargeway.charging;

import jakarta.persistence.*;

import java.time.Duration;
import java.time.Instant;

@Entity
@Table(name = "charging_sessions", indexes = @Index(name = "idx_sessions_user", columnList = "userId"))
public class ChargingSession {
    public static final String CHARGING = "CHARGING";
    public static final String COMPLETED = "COMPLETED";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    private Long bookingId; // empty for the sample history sessions
    @Column(length = 12)
    private String bookingReference;

    @Column(nullable = false, length = 120)
    private String stationName;
    @Column(nullable = false, length = 130)
    private String vehicleLabel;

    private double pricePerKwh;
    private double averagePowerKw; // charging speed used by the simulation
    private double targetKwh;      // the session stops by itself when this is reached
    private int speedFactor;       // simulation speed-up

    @Column(nullable = false, length = 12)
    private String status = CHARGING;

    private double energyKwh;
    private double cost;

    @Column(nullable = false)
    private Instant startedAt = Instant.now();
    private Instant endedAt;

    protected ChargingSession() {
    }

    public ChargingSession(Long userId, Long bookingId, String bookingReference, String stationName, String vehicleLabel,
                           double pricePerKwh, double averagePowerKw, double targetKwh, int speedFactor) {
        this.userId = userId;
        this.bookingId = bookingId;
        this.bookingReference = bookingReference;
        this.stationName = stationName;
        this.vehicleLabel = vehicleLabel;
        this.pricePerKwh = pricePerKwh;
        this.averagePowerKw = averagePowerKw;
        this.targetKwh = targetKwh;
        this.speedFactor = speedFactor;
    }

    /** Builds an already-finished session (used for sample history). */
    public static ChargingSession completed(Long userId, String stationName, String vehicleLabel, double pricePerKwh,
                                            double powerKw, double kwh, Instant startedAt) {
        ChargingSession s = new ChargingSession(userId, null, null, stationName, vehicleLabel, pricePerKwh, powerKw, kwh, 1);
        s.startedAt = startedAt;
        s.finish(kwh, startedAt.plusSeconds((long) (kwh / powerKw * 3600)));
        return s;
    }

    /** Energy delivered so far, based on time since start (simulated). */
    public double energyAt(Instant now) {
        if (!CHARGING.equals(status)) return energyKwh;
        double seconds = Math.max(0, Duration.between(startedAt, now).toMillis() / 1000.0) * speedFactor;
        return Math.min(targetKwh, averagePowerKw * seconds / 3600.0);
    }

    public boolean isTargetReached(Instant now) {
        return CHARGING.equals(status) && energyAt(now) >= targetKwh;
    }

    public void finish(double kwh, Instant at) {
        this.energyKwh = Math.round(kwh * 100) / 100.0;
        this.cost = Math.round(energyKwh * pricePerKwh * 100) / 100.0;
        this.status = COMPLETED;
        this.endedAt = at;
    }

    // Live values for the UI while charging.
    public double getLiveEnergyKwh() { return Math.round(energyAt(Instant.now()) * 100) / 100.0; }
    public double getLiveCost() { return Math.round(energyAt(Instant.now()) * pricePerKwh * 100) / 100.0; }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public Long getBookingId() { return bookingId; }
    public String getBookingReference() { return bookingReference; }
    public String getStationName() { return stationName; }
    public String getVehicleLabel() { return vehicleLabel; }
    public double getPricePerKwh() { return pricePerKwh; }
    public double getAveragePowerKw() { return averagePowerKw; }
    public double getTargetKwh() { return targetKwh; }
    public int getSpeedFactor() { return speedFactor; }
    public String getStatus() { return status; }
    public double getEnergyKwh() { return energyKwh; }
    public double getCost() { return cost; }
    public Instant getStartedAt() { return startedAt; }
    public Instant getEndedAt() { return endedAt; }
}
