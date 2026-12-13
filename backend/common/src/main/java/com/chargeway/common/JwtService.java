package com.chargeway.common;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Creates and checks login tokens (JWT, HS256).
 * All services share the same secret, so any service can confirm who the user is.
 */
@Component
public class JwtService {
    private static final String HEADER = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";
    private static final Base64.Encoder ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder DECODER = Base64.getUrlDecoder();

    private final ObjectMapper mapper;
    private final byte[] secret;
    private final long ttlSeconds;

    public JwtService(ObjectMapper mapper,
                      @Value("${chargeway.jwt.secret}") String secret,
                      @Value("${chargeway.jwt.ttl-hours:12}") long ttlHours) {
        if (secret.length() < 32) {
            throw new IllegalStateException("chargeway.jwt.secret must be at least 32 characters long");
        }
        this.mapper = mapper;
        this.secret = secret.getBytes(StandardCharsets.UTF_8);
        this.ttlSeconds = ttlHours * 3600;
    }

    public String createToken(AuthUser user) {
        try {
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("sub", String.valueOf(user.id()));
            payload.put("email", user.email());
            payload.put("name", user.name());
            payload.put("exp", Instant.now().getEpochSecond() + ttlSeconds);
            String header = ENCODER.encodeToString(HEADER.getBytes(StandardCharsets.UTF_8));
            String body = ENCODER.encodeToString(mapper.writeValueAsBytes(payload));
            return header + "." + body + "." + ENCODER.encodeToString(sign(header + "." + body));
        } catch (Exception e) {
            throw new IllegalStateException("Could not create login token", e);
        }
    }

    public AuthUser verify(String token) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 3) throw ApiException.unauthorized("Invalid login token");
            byte[] expected = sign(parts[0] + "." + parts[1]);
            if (!MessageDigest.isEqual(expected, DECODER.decode(parts[2]))) {
                throw ApiException.unauthorized("Invalid login token");
            }
            JsonNode claims = mapper.readTree(DECODER.decode(parts[1]));
            if (claims.path("exp").asLong() < Instant.now().getEpochSecond()) {
                throw ApiException.unauthorized("Your session has expired. Please sign in again.");
            }
            return new AuthUser(Long.parseLong(claims.path("sub").asText()),
                    claims.path("email").asText(), claims.path("name").asText());
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            throw ApiException.unauthorized("Invalid login token");
        }
    }

    private byte[] sign(String data) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret, "HmacSHA256"));
        return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
    }
}
