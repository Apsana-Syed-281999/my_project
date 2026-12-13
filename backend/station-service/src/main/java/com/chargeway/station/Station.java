package com.chargeway.station;

import jakarta.persistence.*;

@Entity
@Table(name = "stations")
public class Station {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, length = 200)
    private String address;

    @Column(nullable = false, length = 80)
    private String city;

    private double latitude;
    private double longitude;

    @Column(nullable = false, length = 10)
    private String connectorType; // CCS or NACS

    private double powerKw;
    private double pricePerKwh;
    private int totalBays;
    private int availableBays;
    private double rating;

    @Column(length = 300)
    private String amenities; // comma separated, e.g. "Cafe,Wi-Fi,Restrooms"

    @Column(length = 40)
    private String openHours;

    @Version // stops two bookings from taking the last bay at the same time
    private Long version;

    protected Station() {
    }

    public Station(String name, String address, String city, double latitude, double longitude, String connectorType,
                   double powerKw, double pricePerKwh, int totalBays, int availableBays, double rating,
                   String amenities, String openHours) {
        this.name = name;
        this.address = address;
        this.city = city;
        this.latitude = latitude;
        this.longitude = longitude;
        this.connectorType = connectorType;
        this.powerKw = powerKw;
        this.pricePerKwh = pricePerKwh;
        this.totalBays = totalBays;
        this.availableBays = availableBays;
        this.rating = rating;
        this.amenities = amenities;
        this.openHours = openHours;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getAddress() { return address; }
    public String getCity() { return city; }
    public double getLatitude() { return latitude; }
    public double getLongitude() { return longitude; }
    public String getConnectorType() { return connectorType; }
    public double getPowerKw() { return powerKw; }
    public double getPricePerKwh() { return pricePerKwh; }
    public int getTotalBays() { return totalBays; }
    public int getAvailableBays() { return availableBays; }
    public double getRating() { return rating; }
    public String getAmenities() { return amenities; }
    public String getOpenHours() { return openHours; }

    public void changeAvailableBays(int change) {
        this.availableBays = Math.max(0, Math.min(totalBays, availableBays + change));
    }
}
