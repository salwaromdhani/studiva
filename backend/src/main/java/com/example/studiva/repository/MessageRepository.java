package com.example.studiva.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.example.studiva.model.Message;

public interface MessageRepository extends JpaRepository<Message, Long> {

    @Query("""
        select message from Message message
        where message.expediteur.id = :studentId or message.destinataire.id = :studentId
        order by message.dateEnvoi asc
        """)
    List<Message> findForStudent(@Param("studentId") Long studentId);

    @Query("""
        select message from Message message
        where (message.expediteur.id = :studentId and message.destinataire.id = :otherStudentId)
           or (message.expediteur.id = :otherStudentId and message.destinataire.id = :studentId)
        order by message.dateEnvoi asc
        """)
    List<Message> findConversation(
        @Param("studentId") Long studentId,
        @Param("otherStudentId") Long otherStudentId
    );
}
