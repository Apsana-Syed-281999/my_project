package com.chargeway.booking;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "bookings", indexes = @Index(name = "idx_bookings_user", columnList = "userId"))
public class Booking {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 12, unique = true)
    private String reference; // short code shown to the driver, e.g. CW-7K2P9Q

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false)
    private Long vehicleId;

    @Column(nullable = false)
    private Long stationId;

    // Copies of station/vehicle details, so the booking still reads well if those change later.
    @Column(nullable = false, length = 120)
    private String stationName;
    @Column(nullable = false, length = 200)
    private String stationAddress;
    @Column(nullable = false, length = 130)
    private String vehicleLabel;
    @Column(nullable = false, length = 10)
    private String connectorType;
    private double powerKw;
    private double pricePerKwh;

    @Column(nullable = false)
    private Instant startsAt;
    private int durationMinutes;
    private double estimatedKwh;
    private double estimatedCost;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private BookingStatus status = BookingStatus.BOOKED;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    protected Booking() {
    }

    public Booking(String reference, Long userId, Long vehicleId, Long stationId, String stationName, String stationAddress,
                   String vehicleLabel, String connectorType, double powerKw, double pricePerKwh, Instant startsAt,
                   int durationMinutes, double estimatedKwh, double estimatedCost) {
        this.reference = reference;
        this.userId = userId;
        this.vehicleId = vehicleId;
        this.stationId = stationId;
        this.stationName = stationName;
        this.stationAddress = stationAddress;
        this.vehicleLabel = vehicleLabel;
        this.connectorType = connectorType;
        this.powerKw = powerKw;
        this.pricePerKwh = pricePerKwh;
        this.startsAt = startsAt;
        this.durationMinutes = durationMinutes;
        this.estimatedKwh = estimatedKwh;
        this.estimatedCost = estimatedCost;
    }

    public Instant getEndsAt() { return startsAt.plusSeconds(durationMinutes * 60L); }

    public Long getId() { return id; }
    public String getReference() { return reference; }
    public Long getUserId() { return userId; }
    public Long getVehicleId() { return vehicleId; }
    public Long getStationId() { return stationId; }
    public String getStationName() { return stationName; }
    public String getStationAddress() { return stationAddress; }
    public String getVehicleLabel() { return vehicleLabel; }
    public String getConnectorType() { return connectorType; }
    public double getPowerKw() { return powerKw; }
    public double getPricePerKwh() { return pricePerKwh; }
    public Instant getStartsAt() { return startsAt; }
    public int getDurationMinutes() { return durationMinutes; }
    public double getEstimatedKwh() { return estimatedKwh; }
    public double getEstimatedCost() { return estimatedCost; }
    public BookingStatus getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }

    public void setStatus(BookingStatus status) { this.status = status; }
}
