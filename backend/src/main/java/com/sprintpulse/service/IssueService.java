package com.sprintpulse.service;

import com.sprintpulse.dto.IssueCreateRequest;
import com.sprintpulse.dto.IssueResponse;
import com.sprintpulse.dto.IssueUpdateRequest;
import com.sprintpulse.dto.UserSummary;
import com.sprintpulse.entity.Issue;
import com.sprintpulse.entity.Priority;
import com.sprintpulse.entity.Role;
import com.sprintpulse.entity.Status;
import com.sprintpulse.entity.User;
import com.sprintpulse.exception.ForbiddenOperationException;
import com.sprintpulse.exception.ResourceNotFoundException;
import com.sprintpulse.repository.IssueRepository;
import com.sprintpulse.repository.UserRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Business logic and RBAC enforcement for SprintPulse issues.
 * Converts JPA entities into DTOs inside the transaction boundary because
 * {@code spring.jpa.open-in-view=false} closes the Hibernate session once the service returns.
 */
@Service
public class IssueService {

    private final IssueRepository issueRepository;
    private final UserRepository userRepository;

    // Explicit constructor injection keeps dependencies immutable and simplifies unit testing.
    public IssueService(IssueRepository issueRepository, UserRepository userRepository) {
        this.issueRepository = issueRepository;
        this.userRepository = userRepository;
    }

    // @Transactional ensures saving the issue and mapping lazy User relations run atomically
    // within a single persistence context.
    @Transactional
    public IssueResponse createIssue(IssueCreateRequest req, User currentUser) {
        User assignee = resolveAssignee(req.assigneeId());

        Issue issue = new Issue(
                req.title().trim(),
                req.description(),
                // Force initial lifecycle state server-side so clients cannot bypass OPEN triage.
                Status.OPEN,
                req.priority(),
                currentUser,
                assignee
        );

        Issue saved = issueRepository.save(issue);
        return toIssueResponse(saved);
    }

    // readOnly = true signals Hibernate to skip dirty-checking snapshots on fetched entities
    // and allows database read optimizations while still keeping the session open for DTO mapping.
    @Transactional(readOnly = true)
    public List<IssueResponse> getAllIssues(Status status, Priority priority) {
        List<Issue> issues;
        if (status != null && priority != null) {
            issues = issueRepository.findByStatusAndPriority(status, priority);
        } else if (status != null) {
            issues = issueRepository.findByStatus(status);
        } else if (priority != null) {
            issues = issueRepository.findByPriority(priority);
        } else {
            issues = issueRepository.findAll();
        }
        return issues.stream()
                .map(this::toIssueResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public IssueResponse getIssueById(Long id) {
        Issue issue = findIssueOrThrow(id);
        return toIssueResponse(issue);
    }

    @Transactional
    public IssueResponse updateIssue(Long id, IssueUpdateRequest req, User currentUser) {
        Issue issue = findIssueOrThrow(id);

        if (req.title() != null) {
            String trimmedTitle = req.title().trim();
            if (trimmedTitle.isEmpty()) {
                throw new IllegalArgumentException("Title must not be blank");
            }
            issue.setTitle(trimmedTitle);
        }
        if (req.description() != null) {
            issue.setDescription(req.description());
        }
        if (req.status() != null) {
            issue.setStatus(req.status());
        }
        if (req.priority() != null) {
            issue.setPriority(req.priority());
        }
        if (req.assigneeId() != null) {
            issue.setAssignee(resolveAssignee(req.assigneeId()));
        }

        Issue saved = issueRepository.save(issue);
        return toIssueResponse(saved);
    }

    @Transactional
    public void deleteIssue(Long id, User currentUser) {
        Issue issue = findIssueOrThrow(id);

        // Enforce RBAC strictly in the service layer so no controller path can bypass it.
        boolean isAdmin = currentUser != null && currentUser.getRole() == Role.ADMIN;
        boolean isCreator = currentUser != null
                && issue.getCreatedBy() != null
                && issue.getCreatedBy().getId().equals(currentUser.getId());

        if (!isAdmin && !isCreator) {
            throw new ForbiddenOperationException("Only an ADMIN or the issue creator can delete this issue");
        }

        issueRepository.delete(issue);
    }

    private Issue findIssueOrThrow(Long id) {
        return issueRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Issue not found with id: " + id));
    }

    private User resolveAssignee(Long assigneeId) {
        if (assigneeId == null) {
            return null;
        }
        return userRepository.findById(assigneeId)
                .orElseThrow(() -> new ResourceNotFoundException("Assignee not found with id: " + assigneeId));
    }

    private IssueResponse toIssueResponse(Issue issue) {
        return new IssueResponse(
                issue.getId(),
                issue.getTitle(),
                issue.getDescription(),
                issue.getStatus(),
                issue.getPriority(),
                toUserSummary(issue.getCreatedBy()),
                toUserSummary(issue.getAssignee()),
                issue.getCreatedAt(),
                issue.getUpdatedAt()
        );
    }

    private UserSummary toUserSummary(User user) {
        if (user == null) {
            return null;
        }
        return new UserSummary(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole()
        );
    }
}
