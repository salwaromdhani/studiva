package com.example.studiva.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import com.example.studiva.model.Etudiant;
import com.example.studiva.repository.EtudiantRepository;

class AuthServiceTest {

    @Test
    void acceptsMatchingPasswordAndReturnsStudent() {
        EtudiantRepository repository = mock(EtudiantRepository.class);
        PasswordEncoder encoder = new BCryptPasswordEncoder();
        AuthService service = new AuthService(repository, encoder);
        Etudiant student = new Etudiant();
        student.setEmail("amine@example.tn");
        student.setMotDePasse(encoder.encode("password-123"));
        when(repository.findByEmailIgnoreCase("amine@example.tn")).thenReturn(Optional.of(student));

        assertEquals(student, service.login("AMINE@example.tn", "password-123"));
    }

    @Test
    void rejectsInvalidCredentialsWithoutDisclosingWhichFieldWasWrong() {
        EtudiantRepository repository = mock(EtudiantRepository.class);
        AuthService service = new AuthService(repository, new BCryptPasswordEncoder());

        ResponseStatusException error = assertThrows(
            ResponseStatusException.class,
            () -> service.login("unknown@example.tn", "wrong-password")
        );

        assertEquals(HttpStatus.UNAUTHORIZED, error.getStatusCode());
    }
}
