package com.example.studiva.config;

import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import jakarta.servlet.http.HttpSession;

public final class AuthSession {

    private static final String STUDENT_ID_ATTRIBUTE = "authenticatedStudentId";

    private AuthSession() {
    }

    public static void setStudentId(HttpSession session, Long studentId) {
        session.setAttribute(STUDENT_ID_ATTRIBUTE, studentId);
    }

    public static Long requireStudentId(HttpSession session) {
        return studentId(session).orElseThrow(() -> new ResponseStatusException(
            HttpStatus.UNAUTHORIZED, "Connectez-vous pour accéder à la messagerie"));
    }

    public static Optional<Long> studentId(HttpSession session) {
        Object value = session.getAttribute(STUDENT_ID_ATTRIBUTE);
        return value instanceof Long studentId ? Optional.of(studentId) : Optional.empty();
    }
}
