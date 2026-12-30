package com.sprintpulse.exception;

/**
 * Thrown when a requested entity (e.g., Issue or User) does not exist in PostgreSQL.
 * Mapped to HTTP 404 Not Found by {@link GlobalExceptionHandler}.
 */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }
}
