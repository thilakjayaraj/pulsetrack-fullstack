package com.sprintpulse.controller;

import com.sprintpulse.dto.UserSummary;
import com.sprintpulse.entity.Role;
import com.sprintpulse.repository.UserRepository;
import java.util.Comparator;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Authenticated directory endpoint returning safe {@link UserSummary} projections
 * (never exposing {@code passwordHash}) for assignee dropdowns and the Members panel.
 */
@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserRepository userRepository;

    public UserController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<List<UserSummary>> listUsers() {
        Comparator<UserSummary> adminFirstThenName = Comparator
                .comparing((UserSummary u) -> u.role() == Role.ADMIN ? 0 : 1)
                .thenComparing(UserSummary::name, String.CASE_INSENSITIVE_ORDER);

        List<UserSummary> users = userRepository.findAll().stream()
                .map(user -> new UserSummary(
                        user.getId(),
                        user.getName(),
                        user.getEmail(),
                        user.getRole()
                ))
                .sorted(adminFirstThenName)
                .toList();

        return ResponseEntity.ok(users);
    }
}
