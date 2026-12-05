package com.example.studiva.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.example.studiva.dto.MessageCreateRequest;
import com.example.studiva.dto.MessageUpdateRequest;
import com.example.studiva.model.Etudiant;
import com.example.studiva.model.Message;
import com.example.studiva.repository.EtudiantRepository;
import com.example.studiva.repository.MessageRepository;

class MessageServiceTest {

    @Test
    void createsMessageUsingAuthenticatedSenderAndRequestedRecipient() {
        MessageRepository messages = mock(MessageRepository.class);
        EtudiantRepository students = mock(EtudiantRepository.class);
        MessageService service = new MessageService(messages, students);
        Etudiant sender = student(1L);
        Etudiant recipient = student(2L);
        when(students.findById(1L)).thenReturn(Optional.of(sender));
        when(students.findById(2L)).thenReturn(Optional.of(recipient));
        when(messages.save(any(Message.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var saved = service.create(1L, new MessageCreateRequest(2L, "  Bonjour 😊  "));

        assertEquals("Bonjour 😊", saved.contenu());
        assertEquals(1L, saved.expediteur().id());
        assertEquals(2L, saved.destinataire().id());
    }

    @Test
    void preventsEditingAnotherStudentsMessage() {
        MessageRepository messages = mock(MessageRepository.class);
        EtudiantRepository students = mock(EtudiantRepository.class);
        MessageService service = new MessageService(messages, students);
        Message message = new Message();
        message.setId(9L);
        message.setExpediteur(student(1L));
        when(messages.findById(9L)).thenReturn(Optional.of(message));

        ResponseStatusException error = assertThrows(
            ResponseStatusException.class,
            () -> service.update(2L, 9L, new MessageUpdateRequest("Modification interdite"))
        );

        assertEquals(HttpStatus.FORBIDDEN, error.getStatusCode());
        verify(messages, never()).save(any(Message.class));
    }

    @Test
    void preventsDeletingAnotherStudentsMessage() {
        MessageRepository messages = mock(MessageRepository.class);
        EtudiantRepository students = mock(EtudiantRepository.class);
        MessageService service = new MessageService(messages, students);
        Message message = new Message();
        message.setId(9L);
        message.setExpediteur(student(1L));
        when(messages.findById(9L)).thenReturn(Optional.of(message));

        ResponseStatusException error = assertThrows(
            ResponseStatusException.class,
            () -> service.delete(2L, 9L)
        );

        assertEquals(HttpStatus.FORBIDDEN, error.getStatusCode());
        verify(messages, never()).delete(any(Message.class));
    }

    private static Etudiant student(Long id) {
        Etudiant student = new Etudiant();
        student.setId(id);
        student.setPrenom("Étudiant");
        student.setNom(id.toString());
        student.setEmail(id + "@example.tn");
        return student;
    }
}
