package com.example.studiva.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import com.example.studiva.dto.EtudiantCreateRequest;
import com.example.studiva.dto.EtudiantUpdateRequest;
import com.example.studiva.model.Etudiant;
import com.example.studiva.repository.EtudiantRepository;

class EtudiantServiceTest {

    @Test
    void hashesPasswordBeforeSavingStudent() {
        EtudiantRepository repository = org.mockito.Mockito.mock(EtudiantRepository.class);
        PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
        EtudiantService service = new EtudiantService(repository, passwordEncoder);
        when(repository.findByEmail("amine@example.tn")).thenReturn(Optional.empty());
        when(repository.save(any(Etudiant.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Etudiant saved = service.save(new EtudiantCreateRequest(
            "Amine", "Ben Salah", "amine@example.tn", "Licence", "L2",
            "Business Computing", "L2-A", null, "password-123"
        ));

        assertNotEquals("password-123", saved.getMotDePasse());
        assertTrue(passwordEncoder.matches("password-123", saved.getMotDePasse()));
        assertEquals("ESPRIT School of Business (ESB)", saved.getEtablissement());
        assertEquals("Business Computing", saved.getFiliere());
        assertEquals("L2-A", saved.getClasseGroupe());
    }

    @Test
    void rejectsAcademicOptionsThatDoNotMatchTheSelectedLevel() {
        EtudiantRepository repository = org.mockito.Mockito.mock(EtudiantRepository.class);
        EtudiantService service = new EtudiantService(repository, new BCryptPasswordEncoder());

        assertThrows(ResponseStatusException.class, () -> service.save(new EtudiantCreateRequest(
            "Amine", "Ben Salah", "amine@example.tn", "Licence", "M1",
            "Finance Digitale", "", null, "password-123"
        )));
    }

    @Test
    void profileUpdateKeepsExistingPasswordHash() {
        EtudiantRepository repository = org.mockito.Mockito.mock(EtudiantRepository.class);
        PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
        EtudiantService service = new EtudiantService(repository, passwordEncoder);
        Etudiant student = new Etudiant();
        student.setId(1L);
        student.setPrenom("Amine");
        student.setNom("Ben Salah");
        student.setEmail("amine@example.tn");
        student.setMotDePasse("existing-hash");
        student.setImageUrl("https://example.tn/profile.png");
        when(repository.findById(1L)).thenReturn(Optional.of(student));
        when(repository.save(any(Etudiant.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Etudiant updated = service.update(1L, new EtudiantUpdateRequest(
            "Amine", "Ben Salah", "amine@example.tn", "Licence", "L2",
            "Business Computing", "", null
        ));

        assertEquals("existing-hash", updated.getMotDePasse());
        assertEquals("https://example.tn/profile.png", updated.getImageUrl());
        assertEquals("Business Computing", updated.getFiliere());
        assertEquals("L2", updated.getAnnee());
    }

    @Test
    void profileUpdateCanReplaceAndClearImageUrl() {
        EtudiantRepository repository = org.mockito.Mockito.mock(EtudiantRepository.class);
        EtudiantService service = new EtudiantService(repository, new BCryptPasswordEncoder());
        Etudiant student = new Etudiant();
        student.setId(1L);
        student.setNom("Ben Salah");
        student.setPrenom("Amine");
        student.setEmail("amine@example.tn");
        student.setImageUrl("https://example.tn/old.png");
        when(repository.findById(1L)).thenReturn(Optional.of(student));
        when(repository.save(any(Etudiant.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Etudiant updated = service.update(1L, new EtudiantUpdateRequest(
            "Amine", "Ben Salah", "amine@example.tn", "Licence", "L2",
            "Business Computing", "", "https://example.tn/new.png"
        ));

        assertEquals("https://example.tn/new.png", updated.getImageUrl());
        assertEquals("ESPRIT School of Business (ESB)", updated.getEtablissement());

        updated = service.update(1L, new EtudiantUpdateRequest(
            "Amine", "Ben Salah", "amine@example.tn", "Licence", "L2",
            "Business Computing", "", ""
        ));

        assertEquals("", updated.getImageUrl());
    }
}
