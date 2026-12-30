package com.sprintpulse.dto;

import java.time.Instant;
import java.util.Map;

/**
 * Consistent JSON error envelope returned for every API exception.
 * {@code fieldErrors} carries per-field messages for 400 validation failures.
 */
public record ErrorResponse(
        Instant timestamp,
        int status,
        String error,
        String message,
        Map<String, String> fieldErrors
) {
}
