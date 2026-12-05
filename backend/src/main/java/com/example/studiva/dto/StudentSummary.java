package com.example.studiva.dto;

import com.example.studiva.model.Etudiant;

public record StudentSummary(
    Long id,
    String prenom,
    String nom,
    String email,
    String imageUrl
) {
    public static StudentSummary from(Etudiant etudiant) {
        return new StudentSummary(
            etudiant.getId(),
            etudiant.getPrenom(),
            etudiant.getNom(),
            etudiant.getEmail(),
            etudiant.getImageUrl()
        );
    }
}
