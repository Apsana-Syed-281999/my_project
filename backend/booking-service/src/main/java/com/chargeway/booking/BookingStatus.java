package com.chargeway.booking;

public enum BookingStatus {
    BOOKED, CHARGING, COMPLETED, CANCELLED;

    /** BOOKED and CHARGING bookings are still holding a bay. */
    public boolean holdsBay() {
        return this == BOOKED || this == CHARGING;
    }
}
