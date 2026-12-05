package com.example.studiva.model;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Entity
@Table(name = "messages_prives")
public class Message {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Size(max = 2000)
    @Column(nullable = false, length = 2000)
    private String contenu;

    @Column(nullable = false, updatable = false)
    private LocalDateTime dateEnvoi;

    @ManyToOne(optional = false)
    @JoinColumn(name = "expediteur_id", nullable = false)
    private Etudiant expediteur;

    @ManyToOne(optional = false)
    @JoinColumn(name = "destinataire_id", nullable = false)
    private Etudiant destinataire;

    @PrePersist
    public void avantEnregistrement() {
        this.dateEnvoi = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getContenu() { return contenu; }
    public void setContenu(String contenu) { this.contenu = contenu; }

    public LocalDateTime getDateEnvoi() { return dateEnvoi; }
    public void setDateEnvoi(LocalDateTime dateEnvoi) { this.dateEnvoi = dateEnvoi; }

    public Etudiant getExpediteur() { return expediteur; }
    public void setExpediteur(Etudiant expediteur) { this.expediteur = expediteur; }

    public Etudiant getDestinataire() { return destinataire; }
    public void setDestinataire(Etudiant destinataire) { this.destinataire = destinataire; }
}
