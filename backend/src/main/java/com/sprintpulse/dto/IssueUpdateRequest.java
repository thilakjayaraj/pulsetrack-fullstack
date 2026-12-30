package com.sprintpulse.dto;

import com.sprintpulse.entity.Priority;
import com.sprintpulse.entity.Status;
import jakarta.validation.constraints.Size;

/**
 * Validated partial-update payload for modifying an existing issue.
 * Nullable fields let callers update only the attributes they intend to change.
 */
public record IssueUpdateRequest(
        // @Size still guards the DB varchar(160) limit whenever a title is supplied.
        @Size(max = 160, message = "Title must be at most 160 characters")
        String title,

        @Size(max = 5000, message = "Description must be at most 5000 characters")
        String description,

        Status status,

        Priority priority,

        Long assigneeId
) {
}
