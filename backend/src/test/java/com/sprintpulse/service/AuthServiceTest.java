package com.sprintpulse.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.sprintpulse.dto.AuthResponse;
import com.sprintpulse.dto.LoginRequest;
import com.sprintpulse.dto.RegisterRequest;
import com.sprintpulse.entity.Role;
import com.sprintpulse.entity.User;
import com.sprintpulse.exception.DuplicateResourceException;
import com.sprintpulse.repository.UserRepository;
import com.sprintpulse.security.JwtService;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    // Test-only 256-bit secret encoded as Base64.
    private static final String TEST_SECRET = Base64.getEncoder()
            .encodeToString("sprintpulse-unit-test-secret-key-32b!".getBytes(StandardCharsets.UTF_8));

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private AuthenticationManager authenticationManager;

    private JwtService jwtService;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        // Use a real JwtService instance to avoid bytecode-mocking issues on Java 26
        // while verifying genuine HMAC-SHA token generation.
        jwtService = new JwtService(TEST_SECRET, 60_000L);
        authService = new AuthService(userRepository, passwordEncoder, authenticationManager, jwtService);
    }

    @Test
    void register_forcesRoleUserHashesPasswordAndReturnsJwt() {
        RegisterRequest request = new RegisterRequest(
                "Thilak Jayaraj",
                "Thilak@SprintPulse.app",
                "superSecret123"
        );

        when(userRepository.existsByEmail("thilak@sprintpulse.app")).thenReturn(false);
        when(passwordEncoder.encode("superSecret123")).thenReturn("$2a$10$encodedHashValue");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            saved.setId(42L);
            return saved;
        });

        AuthResponse response = authService.register(request);

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());

        User savedUser = captor.getValue();
        assertEquals("Thilak Jayaraj", savedUser.getName());
        assertEquals("thilak@sprintpulse.app", savedUser.getEmail());
        assertEquals(Role.USER, savedUser.getRole());
        assertEquals("$2a$10$encodedHashValue", savedUser.getPasswordHash());
        assertNotEquals("superSecret123", savedUser.getPasswordHash());

        assertTrue(jwtService.isTokenValid(response.token(), "thilak@sprintpulse.app"));
        assertEquals(42L, response.user().id());
        assertEquals(Role.USER, response.user().role());
    }

    @Test
    void register_throwsDuplicateResourceWhenEmailAlreadyExists() {
        RegisterRequest request = new RegisterRequest(
                "Duplicate User",
                "existing@sprintpulse.app",
                "password123"
        );

        when(userRepository.existsByEmail("existing@sprintpulse.app")).thenReturn(true);

        assertThrows(
                DuplicateResourceException.class,
                () -> authService.register(request)
        );
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void login_authenticatesViaAuthenticationManagerAndReturnsAuthResponse() {
        LoginRequest request = new LoginRequest("maya@sprintpulse.app", "password123");

        User existing = new User("Maya Lin", "maya@sprintpulse.app", "$2a$10$hash", Role.USER);
        existing.setId(7L);

        when(userRepository.findByEmail("maya@sprintpulse.app")).thenReturn(Optional.of(existing));

        AuthResponse response = authService.login(request);

        verify(authenticationManager).authenticate(
                new UsernamePasswordAuthenticationToken("maya@sprintpulse.app", "password123")
        );
        assertTrue(jwtService.isTokenValid(response.token(), "maya@sprintpulse.app"));
        assertEquals(7L, response.user().id());
        assertEquals("maya@sprintpulse.app", response.user().email());
    }
}
