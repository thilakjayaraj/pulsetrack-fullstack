package com.sprintpulse.dto;

import com.sprintpulse.entity.Role;

/**
 * Safe public projection of a {@code User} entity.
 * Never includes {@code passwordHash}, preventing credential leaks in API responses.
 */
public record UserSummary(
        Long id,
        String name,
        String email,
        Role role
) {
}
