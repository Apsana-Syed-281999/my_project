package com.chargeway.user;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/** Accounts, login and vehicles ("garage"). Runs on port 8081. */
@SpringBootApplication(scanBasePackages = "com.chargeway")
public class UserServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(UserServiceApplication.class, args);
    }
}
