package com.example.studiva.service;

import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.example.studiva.dto.EtudiantCreateRequest;
import com.example.studiva.dto.EtudiantUpdateRequest;
import com.example.studiva.model.Etudiant;
import com.example.studiva.repository.EtudiantRepository;

@Service
public class EtudiantService {

    private static final String ETABLISSEMENT = "ESPRIT School of Business (ESB)";
    private static final Map<String, Set<String>> FILIERES_PAR_NIVEAU = Map.of(
        "Licence", Set.of("Sciences de Gestion", "Business Computing", "Mathématiques Appliquées"),
        "Master", Set.of(
            "Management Digital & Systèmes d’Information",
            "Marketing Digital",
            "Business Analytics",
            "Comptabilité, Contrôle, Audit",
            "Gestion Actuarielle & Modélisation Mathématique",
            "Finance Digitale"
        )
    );
    private static final Map<String, Set<String>> ANNEES_PAR_NIVEAU = Map.of(
        "Licence", Set.of("L1", "L2", "L3"),
        "Master", Set.of("M1", "M2")
    );

    private final EtudiantRepository repository;
    private final PasswordEncoder passwordEncoder;

    public EtudiantService(EtudiantRepository repository, PasswordEncoder passwordEncoder) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
    }

    // Afficher tous les étudiants
    public List<Etudiant> findAll() {
        return repository.findAll();
    }

    // Rechercher un étudiant par ID
    public Etudiant findById(Long id) {
        return repository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Étudiant introuvable"));
    }

    // Ajouter un étudiant
    public Etudiant save(EtudiantCreateRequest request) {
        validateAcademicInfo(request.niveau(), request.annee(), request.filiere());
        // Règle métier : un email ne peut être utilisé qu'une seule fois
        if (repository.findByEmail(request.email()).isPresent()) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT, "Cet email est déjà utilisé");
        }

        Etudiant etudiant = new Etudiant();
        etudiant.setPrenom(request.prenom());
        etudiant.setNom(request.nom());
        etudiant.setEmail(request.email());
        etudiant.setImageUrl(request.imageUrl());
        applyAcademicInfo(etudiant, request.niveau(), request.annee(), request.filiere(), request.classeGroupe());
        etudiant.setMotDePasse(passwordEncoder.encode(request.motDePasse()));
        return repository.save(etudiant);
    }

    // Modifier un étudiant
    public Etudiant update(Long id, EtudiantUpdateRequest request) {
        validateAcademicInfo(request.niveau(), request.annee(), request.filiere());
        Etudiant ancien = findById(id);
        if (!ancien.getEmail().equals(request.email())
                && repository.findByEmail(request.email()).isPresent()) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT, "Cet email est déjà utilisé");
        }
        ancien.setNom(request.nom());
        ancien.setPrenom(request.prenom());
        ancien.setEmail(request.email());
        if (request.imageUrl() != null) {
            ancien.setImageUrl(request.imageUrl().trim());
        }
        applyAcademicInfo(ancien, request.niveau(), request.annee(), request.filiere(), request.classeGroupe());
        return repository.save(ancien);
    }

    private void validateAcademicInfo(String niveau, String annee, String filiere) {
        if (niveau == null
                || annee == null
                || filiere == null
                || !ANNEES_PAR_NIVEAU.getOrDefault(niveau, Set.of()).contains(annee)
                || !FILIERES_PAR_NIVEAU.getOrDefault(niveau, Set.of()).contains(filiere)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Le niveau, l’année et la filière ne correspondent pas");
        }
    }

    private void applyAcademicInfo(
            Etudiant etudiant, String niveau, String annee, String filiere, String classeGroupe) {
        etudiant.setEtablissement(ETABLISSEMENT);
        etudiant.setNiveau(niveau);
        etudiant.setAnnee(annee);
        etudiant.setFiliere(filiere);
        etudiant.setClasseGroupe(classeGroupe == null ? "" : classeGroupe.trim());
    }

    // Supprimer un étudiant
    public void delete(Long id) {
        Etudiant etudiant = findById(id);
        repository.delete(etudiant);
    }
}