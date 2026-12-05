package com.example.studiva.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record EtudiantCreateRequest(
    @NotBlank(message = "Le prénom est obligatoire")
    @Size(max = 50, message = "Le prénom ne peut dépasser 50 caractères")
    String prenom,

    @NotBlank(message = "Le nom est obligatoire")
    @Size(max = 50, message = "Le nom ne peut dépasser 50 caractères")
    String nom,

    @NotBlank(message = "L'email est obligatoire")
    @Email(message = "Email invalide")
    String email,

    @NotBlank(message = "Le niveau d’études est obligatoire")
    String niveau,

    @NotBlank(message = "L’année universitaire est obligatoire")
    String annee,

    @NotBlank(message = "La filière est obligatoire")
    String filiere,

    @Size(max = 50, message = "La classe ou le groupe ne peut dépasser 50 caractères")
    String classeGroupe,

    @Size(max = 2048, message = "L'URL de la photo ne peut dépasser 2048 caractères")
    @Pattern(
        regexp = "(?i)^(https?://[^\\s]+|/uploads/profiles/[0-9a-f-]+\\.(png|jpg))?$",
        message = "L'image doit être une URL http(s) ou une photo de profil importée"
    )
    String imageUrl,

    @NotBlank(message = "Le mot de passe est obligatoire")
    @Size(min = 8, max = 100, message = "Le mot de passe doit contenir entre 8 et 100 caractères")
    String motDePasse
) {
}
