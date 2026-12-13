package com.chargeway.user;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Creates a demo account the first time the service starts: demo@chargeway.com / Charge@123 */
@Component
public class DemoDataLoader implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(DemoDataLoader.class);
    public static final String DEMO_EMAIL = "demo@chargeway.com";

    private final UserRepository users;
    private final VehicleRepository vehicles;
    private final PasswordEncoder passwords;

    public DemoDataLoader(UserRepository users, VehicleRepository vehicles, PasswordEncoder passwords) {
        this.users = users;
        this.vehicles = vehicles;
        this.passwords = passwords;
    }

    @Override
    public void run(String... args) {
        if (users.existsByEmailIgnoreCase(DEMO_EMAIL)) return;
        User demo = new User("Alex Morgan", DEMO_EMAIL, passwords.encode("Charge@123"));
        demo.setCity("Detroit, MI");
        demo.setPhone("+1 313 555 0142");
        demo = users.save(demo);
        vehicles.save(new Vehicle(demo.getId(), "Chevrolet", "Equinox EV", "EV-2026", "NACS", 85, "volt"));
        vehicles.save(new Vehicle(demo.getId(), "Polestar", "2", "PS-0022", "CCS", 78, "sky"));
        log.info("Demo account ready: {} / Charge@123 (user id {})", DEMO_EMAIL, demo.getId());
    }
}
