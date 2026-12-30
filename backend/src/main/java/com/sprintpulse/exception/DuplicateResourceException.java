package com.sprintpulse.exception;

/**
 * Thrown when attempting to create a resource that violates a uniqueness rule
 * (for example, registering an email address that already exists).
 * Mapped to HTTP 409 Conflict by {@link GlobalExceptionHandler}.
 */
public class DuplicateResourceException extends RuntimeException {

    public DuplicateResourceException(String message) {
        super(message);
    }
}
