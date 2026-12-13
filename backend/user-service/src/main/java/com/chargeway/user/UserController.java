package com.chargeway.user;

import com.chargeway.common.ApiException;
import com.chargeway.common.AuthInterceptor;
import com.chargeway.common.AuthUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class UserController {
    private final UserRepository users;
    private final VehicleRepository vehicles;

    public UserController(UserRepository users, VehicleRepository vehicles) {
        this.users = users;
        this.vehicles = vehicles;
    }

    // ----- profile -----

    @GetMapping("/users/me")
    public User me(@RequestAttribute(AuthInterceptor.USER) AuthUser auth) {
        return findUser(auth.id());
    }

    @PutMapping("/users/me")
    public User updateMe(@RequestAttribute(AuthInterceptor.USER) AuthUser auth, @Valid @RequestBody ProfileRequest request) {
        User user = findUser(auth.id());
        user.setFullName(request.fullName().trim());
        user.setPhone(blankToNull(request.phone()));
        user.setCity(blankToNull(request.city()));
        return users.save(user);
    }

    // ----- vehicles -----

    @GetMapping("/vehicles")
    public List<Vehicle> myVehicles(@RequestAttribute(AuthInterceptor.USER) AuthUser auth) {
        return vehicles.findByUserIdOrderByCreatedAtAsc(auth.id());
    }

    @GetMapping("/vehicles/{id}")
    public Vehicle vehicle(@RequestAttribute(AuthInterceptor.USER) AuthUser auth, @PathVariable Long id) {
        return vehicles.findByIdAndUserId(id, auth.id())
                .orElseThrow(() -> ApiException.notFound("Vehicle not found in your garage"));
    }

    @PostMapping("/vehicles")
    @ResponseStatus(HttpStatus.CREATED)
    public Vehicle addVehicle(@RequestAttribute(AuthInterceptor.USER) AuthUser auth, @Valid @RequestBody VehicleRequest r) {
        if (vehicles.countByUserId(auth.id()) >= 10) {
            throw ApiException.badRequest("You can save up to 10 vehicles");
        }
        return vehicles.save(new Vehicle(auth.id(), r.make().trim(), r.model().trim(), blankToNull(r.plate()),
                r.connectorType(), r.batteryKwh(), r.color() == null ? "volt" : r.color()));
    }

    @DeleteMapping("/vehicles/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteVehicle(@RequestAttribute(AuthInterceptor.USER) AuthUser auth, @PathVariable Long id) {
        vehicles.delete(vehicle(auth, id));
    }

    private User findUser(Long id) {
        return users.findById(id).orElseThrow(() -> ApiException.unauthorized("Account not found. Please sign in again."));
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    public record ProfileRequest(
            @NotBlank(message = "Please enter your name") @Size(max = 120) String fullName,
            @Size(max = 30, message = "Phone number is too long") String phone,
            @Size(max = 80, message = "City is too long") String city) {
    }

    public record VehicleRequest(
            @NotBlank(message = "Please enter the make") @Size(max = 60) String make,
            @NotBlank(message = "Please enter the model") @Size(max = 60) String model,
            @Size(max = 20, message = "Plate number is too long") String plate,
            @NotBlank @Pattern(regexp = "CCS|NACS", message = "Connector must be CCS or NACS") String connectorType,
            @DecimalMin(value = "10", message = "Battery must be at least 10 kWh")
            @DecimalMax(value = "250", message = "Battery must be at most 250 kWh") double batteryKwh,
            @Size(max = 20) String color) {
    }
}
