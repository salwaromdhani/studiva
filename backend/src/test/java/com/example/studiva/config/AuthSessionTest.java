package com.example.studiva.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import jakarta.servlet.http.HttpSession;

class AuthSessionTest {

    @Test
    void requiresAnAuthenticatedStudentId() {
        HttpSession session = mock(HttpSession.class);
        when(session.getAttribute("authenticatedStudentId")).thenReturn(null);

        ResponseStatusException error = assertThrows(
            ResponseStatusException.class,
            () -> AuthSession.requireStudentId(session)
        );

        assertEquals(HttpStatus.UNAUTHORIZED, error.getStatusCode());
    }

    @Test
    void returnsStudentIdFromSession() {
        HttpSession session = mock(HttpSession.class);
        when(session.getAttribute("authenticatedStudentId")).thenReturn(23L);

        assertEquals(23L, AuthSession.requireStudentId(session));
    }
}
