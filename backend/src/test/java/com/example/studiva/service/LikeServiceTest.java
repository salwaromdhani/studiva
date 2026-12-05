package com.example.studiva.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;

import com.example.studiva.model.Etudiant;
import com.example.studiva.model.Like;
import com.example.studiva.model.Publication;
import com.example.studiva.model.ReactionType;
import com.example.studiva.repository.EtudiantRepository;
import com.example.studiva.repository.LikeRepository;
import com.example.studiva.repository.PublicationRepository;

class LikeServiceTest {

    @Test
    void createsLikeWithRequestedReaction() {
        LikeRepository likeRepository = mock(LikeRepository.class);
        EtudiantRepository etudiantRepository = mock(EtudiantRepository.class);
        PublicationRepository publicationRepository = mock(PublicationRepository.class);
        when(likeRepository.existsByEtudiantIdAndPublicationId(1L, 2L)).thenReturn(false);
        when(etudiantRepository.findById(1L)).thenReturn(Optional.of(new Etudiant()));
        when(publicationRepository.findById(2L)).thenReturn(Optional.of(new Publication()));
        when(likeRepository.save(any(Like.class))).thenAnswer(invocation -> invocation.getArgument(0));
        LikeService service = new LikeService(likeRepository, etudiantRepository, publicationRepository);

        Like saved = service.save(1L, 2L, ReactionType.SMILE);

        assertEquals(ReactionType.SMILE, saved.getReactionType());
    }

    @Test
    void changesReactionOnExistingLike() {
        LikeRepository likeRepository = mock(LikeRepository.class);
        Like like = new Like();
        like.setId(7L);
        like.setReactionType(ReactionType.HEART);
        when(likeRepository.findById(7L)).thenReturn(Optional.of(like));
        when(likeRepository.save(any(Like.class))).thenAnswer(invocation -> invocation.getArgument(0));
        LikeService service = new LikeService(
            likeRepository,
            mock(EtudiantRepository.class),
            mock(PublicationRepository.class)
        );

        Like saved = service.updateReaction(7L, ReactionType.AGREE);

        assertEquals(ReactionType.AGREE, saved.getReactionType());
    }

    @Test
    void treatsLegacyReactionWithoutTypeAsHeart() {
        Like like = new Like();
        like.setReactionType(null);

        assertEquals(ReactionType.HEART, like.getReactionType());
    }
}
