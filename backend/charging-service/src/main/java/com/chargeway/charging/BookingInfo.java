package com.chargeway.charging;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.time.Instant;

/** The parts of a booking (from booking-service) that a session needs. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record BookingInfo(Long id, String reference, String stationName, String vehicleLabel, double powerKw,
                          double pricePerKwh, double estimatedKwh, Instant endsAt, String status) {
}
