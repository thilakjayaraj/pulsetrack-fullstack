package com.sprintpulse.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.sprintpulse.dto.IssueCreateRequest;
import com.sprintpulse.dto.IssueResponse;
import com.sprintpulse.entity.Issue;
import com.sprintpulse.entity.Priority;
import com.sprintpulse.entity.Role;
import com.sprintpulse.entity.Status;
import com.sprintpulse.entity.User;
import com.sprintpulse.exception.ForbiddenOperationException;
import com.sprintpulse.exception.ResourceNotFoundException;
import com.sprintpulse.repository.IssueRepository;
import com.sprintpulse.repository.UserRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class IssueServiceTest {

    @Mock
    private IssueRepository issueRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private IssueService issueService;

    private User creator;
    private User otherUser;
    private User admin;
    private Issue existingIssue;

    @BeforeEach
    void setUp() {
        creator = new User("Maya Lin", "maya@sprintpulse.app", "hashed-pw", Role.USER);
        creator.setId(1L);

        otherUser = new User("Arjun Rao", "arjun@sprintpulse.app", "hashed-pw", Role.USER);
        otherUser.setId(2L);

        admin = new User("Admin User", "admin@sprintpulse.app", "hashed-pw", Role.ADMIN);
        admin.setId(3L);

        existingIssue = new Issue(
                "Add JWT filter",
                "Validate Bearer tokens",
                Status.OPEN,
                Priority.HIGH,
                creator,
                null
        );
        existingIssue.setId(10L);
        existingIssue.setCreatedAt(Instant.now());
        existingIssue.setUpdatedAt(Instant.now());
    }

    @Test
    void createIssue_forcesStatusOpenAndAssignsCreatedBy() {
        IssueCreateRequest request = new IssueCreateRequest(
                "  Implement board filter  ",
                "Filter by status and priority",
                Priority.MEDIUM,
                null
        );

        when(issueRepository.save(any(Issue.class))).thenAnswer(invocation -> {
            Issue saved = invocation.getArgument(0);
            saved.setId(101L);
            saved.setCreatedAt(Instant.now());
            saved.setUpdatedAt(Instant.now());
            return saved;
        });

        IssueResponse response = issueService.createIssue(request, creator);

        ArgumentCaptor<Issue> captor = ArgumentCaptor.forClass(Issue.class);
        verify(issueRepository).save(captor.capture());

        Issue captured = captor.getValue();
        assertEquals("Implement board filter", captured.getTitle());
        assertEquals(Status.OPEN, captured.getStatus());
        assertEquals(Priority.MEDIUM, captured.getPriority());
        assertEquals(creator, captured.getCreatedBy());
        assertNull(captured.getAssignee());

        assertEquals(101L, response.id());
        assertEquals(Status.OPEN, response.status());
        assertEquals(creator.getId(), response.createdBy().id());
    }

    @Test
    void createIssue_throwsResourceNotFoundWhenAssigneeMissing() {
        IssueCreateRequest request = new IssueCreateRequest(
                "Assign missing user",
                "Should fail cleanly",
                Priority.HIGH,
                999L
        );

        when(userRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> issueService.createIssue(request, creator)
        );
        verify(issueRepository, never()).save(any(Issue.class));
    }

    @Test
    void getIssueById_returnsMappedResponseWhenFound() {
        when(issueRepository.findById(10L)).thenReturn(Optional.of(existingIssue));

        IssueResponse response = issueService.getIssueById(10L);

        assertNotNull(response);
        assertEquals(10L, response.id());
        assertEquals("Add JWT filter", response.title());
        assertEquals(Status.OPEN, response.status());
        assertEquals(Priority.HIGH, response.priority());
        assertEquals(creator.getEmail(), response.createdBy().email());
    }

    @Test
    void getIssueById_throwsResourceNotFoundWhenMissing() {
        when(issueRepository.findById(404L)).thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> issueService.getIssueById(404L)
        );
    }

    @Test
    void getAllIssues_delegatesToExpectedRepositoryQueries() {
        when(issueRepository.findAll()).thenReturn(List.of(existingIssue));
        when(issueRepository.findByStatus(Status.OPEN)).thenReturn(List.of(existingIssue));
        when(issueRepository.findByPriority(Priority.HIGH)).thenReturn(List.of(existingIssue));
        when(issueRepository.findByStatusAndPriority(Status.OPEN, Priority.HIGH))
                .thenReturn(List.of(existingIssue));

        assertEquals(1, issueService.getAllIssues(null, null).size());
        verify(issueRepository).findAll();

        assertEquals(1, issueService.getAllIssues(Status.OPEN, null).size());
        verify(issueRepository).findByStatus(Status.OPEN);

        assertEquals(1, issueService.getAllIssues(null, Priority.HIGH).size());
        verify(issueRepository).findByPriority(Priority.HIGH);

        assertEquals(1, issueService.getAllIssues(Status.OPEN, Priority.HIGH).size());
        verify(issueRepository).findByStatusAndPriority(Status.OPEN, Priority.HIGH);
    }

    @Test
    void deleteIssue_succeedsForCreatorUser() {
        when(issueRepository.findById(10L)).thenReturn(Optional.of(existingIssue));

        issueService.deleteIssue(10L, creator);

        verify(issueRepository).delete(existingIssue);
    }

    @Test
    void deleteIssue_succeedsForAdminEvenWhenNotCreator() {
        when(issueRepository.findById(10L)).thenReturn(Optional.of(existingIssue));

        issueService.deleteIssue(10L, admin);

        verify(issueRepository).delete(existingIssue);
    }

    @Test
    void deleteIssue_throwsForbiddenForDifferentRegularUser() {
        when(issueRepository.findById(10L)).thenReturn(Optional.of(existingIssue));

        assertThrows(
                ForbiddenOperationException.class,
                () -> issueService.deleteIssue(10L, otherUser)
        );
        verify(issueRepository, never()).delete(any(Issue.class));
    }
}
