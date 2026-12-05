package com.example.studiva.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.studiva.config.AuthSession;
import com.example.studiva.dto.MessageCreateRequest;
import com.example.studiva.dto.MessageResponse;
import com.example.studiva.dto.MessageUpdateRequest;
import com.example.studiva.service.MessageService;

import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/messages")
public class MessageController {

    private final MessageService messageService;

    public MessageController(MessageService messageService) {
        this.messageService = messageService;
    }

    @GetMapping
    public List<MessageResponse> getMessages(HttpSession session) {
        return messageService.findForStudent(AuthSession.requireStudentId(session));
    }

    @GetMapping("/conversation/{otherStudentId}")
    public List<MessageResponse> getConversation(
        @PathVariable Long otherStudentId,
        HttpSession session
    ) {
        return messageService.findConversation(
            AuthSession.requireStudentId(session),
            otherStudentId
        );
    }

    @PostMapping
    public ResponseEntity<MessageResponse> create(
        @Valid @RequestBody MessageCreateRequest request,
        HttpSession session
    ) {
        MessageResponse message = messageService.create(
            AuthSession.requireStudentId(session),
            request
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(message);
    }

    @PutMapping("/{id}")
    public MessageResponse update(
        @PathVariable Long id,
        @Valid @RequestBody MessageUpdateRequest request,
        HttpSession session
    ) {
        return messageService.update(
            AuthSession.requireStudentId(session),
            id,
            request
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id, HttpSession session) {
        messageService.delete(AuthSession.requireStudentId(session), id);
        return ResponseEntity.noContent().build();
    }
}
