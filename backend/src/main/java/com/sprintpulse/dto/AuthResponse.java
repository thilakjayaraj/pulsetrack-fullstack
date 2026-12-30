package com.sprintpulse.dto;

/**
 * Returned by {@code /api/auth/register} and {@code /api/auth/login} with a signed JWT
 * and a safe {@link UserSummary} projection (no password hash).
 */
public record AuthResponse(
        String token,
        UserSummary user
) {
}
