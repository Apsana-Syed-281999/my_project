package com.chargeway.user;

import com.chargeway.common.ApiException;
import com.chargeway.common.AuthUser;
import com.chargeway.common.JwtService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final JwtService jwt;

    public AuthController(UserRepository users, PasswordEncoder passwords, JwtService jwt) {
        this.users = users;
        this.passwords = passwords;
        this.jwt = jwt;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (users.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("An account with this email already exists. Try signing in.");
        }
        User user = users.save(new User(request.fullName().trim(), email, passwords.encode(request.password())));
        return respond(user);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        User user = users.findByEmailIgnoreCase(request.email().trim())
                .filter(u -> passwords.matches(request.password(), u.getPasswordHash()))
                .orElseThrow(() -> ApiException.unauthorized("Incorrect email or password"));
        return respond(user);
    }

    private AuthResponse respond(User user) {
        String token = jwt.createToken(new AuthUser(user.getId(), user.getEmail(), user.getFullName()));
        return new AuthResponse(token, user);
    }

    public record RegisterRequest(
            @NotBlank(message = "Please enter your name") @Size(max = 120, message = "Name is too long") String fullName,
            @NotBlank(message = "Please enter your email") @Email(message = "Please enter a valid email") String email,
            @NotBlank(message = "Please choose a password") @Size(min = 8, max = 72, message = "Password must be 8–72 characters") String password) {
    }

    public record LoginRequest(
            @NotBlank(message = "Please enter your email") String email,
            @NotBlank(message = "Please enter your password") String password) {
    }

    public record AuthResponse(String token, User user) {
    }
}
