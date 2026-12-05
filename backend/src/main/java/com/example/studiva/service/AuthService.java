package com.example.studiva.service;

import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.example.studiva.model.Etudiant;
import com.example.studiva.repository.EtudiantRepository;

@Service
public class AuthService {

    private final EtudiantRepository etudiantRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthService(EtudiantRepository etudiantRepository, PasswordEncoder passwordEncoder) {
        this.etudiantRepository = etudiantRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public Etudiant login(String email, String motDePasse) {
        Etudiant etudiant = etudiantRepository.findByEmailIgnoreCase(email.trim().toLowerCase(Locale.ROOT))
            .filter(candidate -> candidate.getMotDePasse() != null
                && passwordEncoder.matches(motDePasse, candidate.getMotDePasse()))
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.UNAUTHORIZED, "Adresse e-mail ou mot de passe invalide"));
        return etudiant;
    }

    public Etudiant findById(Long id) {
        return etudiantRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.UNAUTHORIZED, "La session n’est plus valide"));
    }
}
