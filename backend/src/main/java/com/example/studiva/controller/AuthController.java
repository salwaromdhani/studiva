package com.example.studiva.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.studiva.config.AuthSession;
import com.example.studiva.dto.LoginRequest;
import com.example.studiva.dto.StudentSummary;
import com.example.studiva.model.Etudiant;
import com.example.studiva.service.AuthService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public StudentSummary login(
        @Valid @RequestBody LoginRequest request,
        HttpServletRequest servletRequest
    ) {
        HttpSession existingSession = servletRequest.getSession(false);
        if (existingSession != null) {
            existingSession.invalidate();
        }
        Etudiant student = authService.login(request.email(), request.motDePasse());
        HttpSession session = servletRequest.getSession(true);
        AuthSession.setStudentId(session, student.getId());
        return StudentSummary.from(student);
    }

    @GetMapping("/me")
    public ResponseEntity<StudentSummary> currentStudent(HttpSession session) {
        return AuthSession.studentId(session)
            .map(authService::findById)
            .map(StudentSummary::from)
            .map(ResponseEntity::ok)
            .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }

}
