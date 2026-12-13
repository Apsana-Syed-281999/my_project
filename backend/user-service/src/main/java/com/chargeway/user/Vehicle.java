package com.chargeway.user;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "vehicles", indexes = @Index(name = "idx_vehicles_user", columnList = "userId"))
public class Vehicle {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false, length = 60)
    private String make;

    @Column(nullable = false, length = 60)
    private String model;

    @Column(length = 20)
    private String plate;

    @Column(nullable = false, length = 10)
    private String connectorType; // CCS or NACS

    private double batteryKwh;

    @Column(length = 20)
    private String color; // used for the car accent in the UI

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    protected Vehicle() {
    }

    public Vehicle(Long userId, String make, String model, String plate, String connectorType, double batteryKwh, String color) {
        this.userId = userId;
        this.make = make;
        this.model = model;
        this.plate = plate;
        this.connectorType = connectorType;
        this.batteryKwh = batteryKwh;
        this.color = color;
    }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public String getMake() { return make; }
    public String getModel() { return model; }
    public String getPlate() { return plate; }
    public String getConnectorType() { return connectorType; }
    public double getBatteryKwh() { return batteryKwh; }
    public String getColor() { return color; }
    public Instant getCreatedAt() { return createdAt; }
}
