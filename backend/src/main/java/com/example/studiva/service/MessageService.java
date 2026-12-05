package com.example.studiva.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.example.studiva.dto.MessageCreateRequest;
import com.example.studiva.dto.MessageResponse;
import com.example.studiva.dto.MessageUpdateRequest;
import com.example.studiva.model.Etudiant;
import com.example.studiva.model.Message;
import com.example.studiva.repository.EtudiantRepository;
import com.example.studiva.repository.MessageRepository;

@Service
public class MessageService {

    private final MessageRepository messageRepository;
    private final EtudiantRepository etudiantRepository;

    public MessageService(MessageRepository messageRepository, EtudiantRepository etudiantRepository) {
        this.messageRepository = messageRepository;
        this.etudiantRepository = etudiantRepository;
    }

    public List<MessageResponse> findForStudent(Long studentId) {
        return messageRepository.findForStudent(studentId).stream()
            .map(MessageResponse::from)
            .toList();
    }

    public List<MessageResponse> findConversation(Long studentId, Long otherStudentId) {
        if (studentId.equals(otherStudentId)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Une conversation doit avoir deux étudiants différents");
        }
        requireStudent(otherStudentId);
        return messageRepository.findConversation(studentId, otherStudentId).stream()
            .map(MessageResponse::from)
            .toList();
    }

    public MessageResponse create(Long senderId, MessageCreateRequest request) {
        if (senderId.equals(request.destinataireId())) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Vous ne pouvez pas vous envoyer un message");
        }

        Etudiant expediteur = requireStudent(senderId);
        Etudiant destinataire = requireStudent(request.destinataireId());
        Message message = new Message();
        message.setContenu(request.contenu().trim());
        message.setExpediteur(expediteur);
        message.setDestinataire(destinataire);
        return MessageResponse.from(messageRepository.save(message));
    }

    public MessageResponse update(Long senderId, Long messageId, MessageUpdateRequest request) {
        Message message = requireMessage(messageId);
        requireSender(senderId, message);
        message.setContenu(request.contenu().trim());
        return MessageResponse.from(messageRepository.save(message));
    }

    public void delete(Long senderId, Long messageId) {
        Message message = requireMessage(messageId);
        requireSender(senderId, message);
        messageRepository.delete(message);
    }

    private Etudiant requireStudent(Long id) {
        return etudiantRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Étudiant introuvable"));
    }

    private Message requireMessage(Long id) {
        return messageRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Message introuvable"));
    }

    private void requireSender(Long senderId, Message message) {
        if (!message.getExpediteur().getId().equals(senderId)) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN, "Seul l’expéditeur peut modifier ou supprimer ce message");
        }
    }
}
