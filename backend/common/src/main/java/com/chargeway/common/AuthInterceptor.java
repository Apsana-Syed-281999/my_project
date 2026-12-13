package com.chargeway.common;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * Runs before every protected API call. It reads "Authorization: Bearer <token>",
 * checks it, and stores the user so controllers can use @RequestAttribute(AuthInterceptor.USER).
 */
@Component
public class AuthInterceptor implements HandlerInterceptor {
    public static final String USER = "authUser";

    private final JwtService jwt;

    public AuthInterceptor(JwtService jwt) {
        this.jwt = jwt;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) return true;
        String header = request.getHeader("Authorization");
        if (header == null || !header.startsWith("Bearer ")) {
            throw ApiException.unauthorized("Please sign in to continue");
        }
        request.setAttribute(USER, jwt.verify(header.substring(7).trim()));
        return true;
    }
}
