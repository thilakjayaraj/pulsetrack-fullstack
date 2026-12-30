package com.sprintpulse.dto;

import com.sprintpulse.entity.Priority;
import com.sprintpulse.entity.Status;
import java.time.Instant;

/**
 * API response representation of a Kanban issue.
 * Uses {@link UserSummary} projections so raw JPA entities and password hashes
 * are never serialized directly to clients.
 */
public record IssueResponse(
        Long id,
        String title,
        String description,
        Status status,
        Priority priority,
        UserSummary createdBy,
        UserSummary assignee,
        Instant createdAt,
        Instant updatedAt
) {
}
