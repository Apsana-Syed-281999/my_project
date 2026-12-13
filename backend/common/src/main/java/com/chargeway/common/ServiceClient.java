package com.chargeway.common;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.function.Supplier;

/** Lets one service call another (for example, bookings asks stations for station details). */
@Component
public class ServiceClient {
    private final RestClient rest;
    private final ObjectMapper mapper;

    public ServiceClient(RestClient.Builder builder, ObjectMapper mapper) {
        // The JDK HTTP client supports PATCH (the older HttpURLConnection does not).
        HttpClient http = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(3))
                .build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(http);
        factory.setReadTimeout(Duration.ofSeconds(5));
        this.rest = builder.requestFactory(factory).build();
        this.mapper = mapper;
    }

    public <T> T get(String serviceName, String url, String authorization, Class<T> type) {
        return call(serviceName, () -> rest.get()
                .uri(url)
                .headers(h -> addAuth(h, authorization))
                .retrieve()
                .body(type));
    }

    public <T> T patch(String serviceName, String url, String authorization, Object body, Class<T> type) {
        return call(serviceName, () -> rest.patch()
                .uri(url)
                .headers(h -> addAuth(h, authorization))
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(type));
    }

    private void addAuth(HttpHeaders headers, String authorization) {
        if (authorization != null) headers.set(HttpHeaders.AUTHORIZATION, authorization);
    }

    private <T> T call(String serviceName, Supplier<T> request) {
        try {
            return request.get();
        } catch (RestClientResponseException e) {
            HttpStatus status = HttpStatus.resolve(e.getStatusCode().value());
            if (status == null || status.is5xxServerError()) {
                throw new ApiException(HttpStatus.BAD_GATEWAY, "The " + serviceName + " had a problem. Please try again.");
            }
            throw new ApiException(status, readMessage(e.getResponseBodyAsString(), serviceName));
        } catch (ResourceAccessException e) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "The " + serviceName + " is not running. Please start it and try again.");
        }
    }

    private String readMessage(String body, String serviceName) {
        try {
            String message = mapper.readTree(body).path("message").asText();
            return message.isBlank() ? "The " + serviceName + " rejected the request" : message;
        } catch (Exception e) {
            return "The " + serviceName + " rejected the request";
        }
    }
}
