package com.sprintpulse.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.sprintpulse.entity.Role;
import com.sprintpulse.entity.User;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class JwtServiceTest {

    // Test-only 256-bit secret encoded as Base64.
    private static final String TEST_SECRET = Base64.getEncoder()
            .encodeToString("sprintpulse-unit-test-secret-key-32b!".getBytes(StandardCharsets.UTF_8));

    private JwtService jwtService;
    private User user;

    @BeforeEach
    void setUp() {
        jwtService = new JwtService(TEST_SECRET, 60_000L);
        user = new User("Maya Lin", "maya@sprintpulse.app", "hashed-pw", Role.USER);
        user.setId(1L);
    }

    @Test
    void generateToken_producesValidTokenWithExpectedEmailSubject() {
        String token = jwtService.generateToken(user);

        assertEquals("maya@sprintpulse.app", jwtService.extractEmail(token));
        assertTrue(jwtService.isTokenValid(token, "maya@sprintpulse.app"));
        assertFalse(jwtService.isTokenValid(token, "other@sprintpulse.app"));
    }

    @Test
    void isTokenValid_rejectsTamperedToken() {
        String token = jwtService.generateToken(user);
        String tampered = token.substring(0, token.length() - 2) + (token.endsWith("aa") ? "bb" : "aa");

        assertFalse(jwtService.isTokenValid(tampered, "maya@sprintpulse.app"));
    }

    @Test
    void isTokenValid_rejectsExpiredToken() {
        JwtService expiredJwtService = new JwtService(TEST_SECRET, -1_000L);
        String expiredToken = expiredJwtService.generateToken(user);

        assertFalse(jwtService.isTokenValid(expiredToken, "maya@sprintpulse.app"));
    }
}
