package com.chargeway.station;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

/** Adds sample stations around Detroit the first time the service starts. */
@Component
public class StationSeeder implements CommandLineRunner {
    private final StationRepository stations;

    public StationSeeder(StationRepository stations) {
        this.stations = stations;
    }

    @Override
    public void run(String... args) {
        if (stations.count() > 0) return;
        stations.saveAll(List.of(
                new Station("Riverside Fast Charge", "120 River Street", "Detroit, MI", 42.3314, -83.0458, "CCS", 150, 0.42, 6, 4, 4.7, "Cafe,Restrooms,Wi-Fi", "24/7"),
                new Station("Market Square Charging", "45 Grand Avenue", "Detroit, MI", 42.3370, -83.0520, "CCS", 100, 0.38, 8, 6, 4.5, "Shopping,Restrooms", "6 AM – 11 PM"),
                new Station("North Loop EV Hub", "780 Oak Road", "Detroit, MI", 42.3500, -83.0300, "NACS", 250, 0.49, 4, 2, 4.8, "Lounge,Wi-Fi,Restrooms", "24/7"),
                new Station("Midtown Supercharge Plaza", "4500 Woodward Avenue", "Detroit, MI", 42.3540, -83.0640, "NACS", 250, 0.45, 12, 8, 4.9, "Food court,Wi-Fi", "24/7"),
                new Station("Eastern Market Plug-In", "2934 Russell Street", "Detroit, MI", 42.3476, -83.0410, "CCS", 50, 0.29, 4, 3, 4.2, "Market,Parking", "7 AM – 9 PM"),
                new Station("Corktown Charge Co.", "1500 Michigan Avenue", "Detroit, MI", 42.3315, -83.0700, "CCS", 350, 0.55, 6, 1, 4.6, "Cafe,Wi-Fi", "24/7")
        ));
    }
}
