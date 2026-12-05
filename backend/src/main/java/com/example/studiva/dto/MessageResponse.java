package com.example.studiva.dto;

import java.time.LocalDateTime;

import com.example.studiva.model.Message;

public record MessageResponse(
    Long id,
    String contenu,
    LocalDateTime dateEnvoi,
    StudentSummary expediteur,
    StudentSummary destinataire
) {
    public static MessageResponse from(Message message) {
        return new MessageResponse(
            message.getId(),
            message.getContenu(),
            message.getDateEnvoi(),
            StudentSummary.from(message.getExpediteur()),
            StudentSummary.from(message.getDestinataire())
        );
    }
}
