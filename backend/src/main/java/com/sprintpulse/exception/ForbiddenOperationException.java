package com.sprintpulse.exception;

/**
 * Thrown when an authenticated user attempts an action prohibited by RBAC rules
 * (for example, deleting an issue created by another user without ADMIN role).
 * Mapped to HTTP 403 Forbidden by {@link GlobalExceptionHandler}.
 */
public class ForbiddenOperationException extends RuntimeException {

    public ForbiddenOperationException(String message) {
        super(message);
    }
}
