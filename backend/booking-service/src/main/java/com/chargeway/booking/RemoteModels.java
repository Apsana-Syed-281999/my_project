package com.chargeway.booking;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/** The parts of other services' JSON that this service needs. */
public final class RemoteModels {
    private RemoteModels() {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record VehicleInfo(Long id, String make, String model, String connectorType, double batteryKwh) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record StationInfo(Long id, String name, String address, String connectorType, double powerKw,
                              double pricePerKwh, int availableBays) {
    }

    public record BayChange(int change) {
    }
}
