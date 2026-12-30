package com.sprintpulse.repository;

import com.sprintpulse.entity.Issue;
import com.sprintpulse.entity.Priority;
import com.sprintpulse.entity.Status;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IssueRepository extends JpaRepository<Issue, Long> {

    List<Issue> findByStatus(Status status);

    List<Issue> findByPriority(Priority priority);

    List<Issue> findByStatusAndPriority(Status status, Priority priority);
}
