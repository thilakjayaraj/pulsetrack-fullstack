package com.sprintpulse.dto;

import com.sprintpulse.entity.Priority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Validated payload for creating a new Kanban issue.
 * Jakarta Validation constraints reject bad input at the API boundary before
 * it ever reaches {@code IssueService} or PostgreSQL.
 */
public record IssueCreateRequest(
        // @NotBlank rejects null, empty, and whitespace-only titles; @Size matches the DB varchar(160) limit.
        @NotBlank(message = "Title is required")
        @Size(max = 160, message = "Title must be at most 160 characters")
        String title,

        // Optional description capped to protect storage and response payloads.
        @Size(max = 5000, message = "Description must be at most 5000 characters")
        String description,

        // @NotNull guarantees every issue has an explicit priority tier on creation.
        @NotNull(message = "Priority is required")
        Priority priority,

        // Nullable: newly created issues may remain unassigned.
        Long assigneeId
) {
}
