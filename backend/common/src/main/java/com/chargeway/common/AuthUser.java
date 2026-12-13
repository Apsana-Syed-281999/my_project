package com.chargeway.common;

/** The signed-in user, read from the login token. */
public record AuthUser(Long id, String email, String name) {
}
