package com.agrilink.publication.service;

import com.agrilink.publication.common.exception.DuplicateResourceException;
import com.agrilink.publication.common.exception.ForbiddenOperationException;
import com.agrilink.publication.common.exception.ResourceNotFoundException;
import com.agrilink.publication.dto.CommentaireRequest;
import com.agrilink.publication.dto.PostRequest;
import com.agrilink.publication.dto.PostResponse;
import com.agrilink.publication.entity.Post;
import com.agrilink.publication.mapper.PublicationMapper;
import com.agrilink.publication.messaging.PublicationCreatedEvent;
import com.agrilink.publication.messaging.PublicationEventPublisher;
import com.agrilink.publication.repository.CommentaireRepository;
import com.agrilink.publication.repository.FavorisRepository;
import com.agrilink.publication.repository.LikeRepository;
import com.agrilink.publication.repository.PostRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PostServiceTest {

    @Mock
    private PostRepository postRepository;
    @Mock
    private CommentaireRepository commentaireRepository;
    @Mock
    private LikeRepository likeRepository;
    @Mock
    private FavorisRepository favorisRepository;
    @Mock
    private com.agrilink.publication.repository.UserReputationRepository reputationRepository;
    @Mock
    private com.agrilink.publication.repository.ModerationReportRepository reportRepository;
    @Mock
    private PublicationEventPublisher eventPublisher;
    @Mock
    private NotificationService notificationService;
    @Spy
    private IntelligenceService intelligenceService = new IntelligenceService();
    @Spy
    private PublicationMapper mapper = new PublicationMapper();

    @InjectMocks
    private PostService postService;

    @Test
    void createPost_savesAndPublishesEvent() {
        PostRequest request = new PostRequest("Irrigation tips", "Use drip irrigation.", "Irrigation", "#Irrigation", null, false);
        Post saved = Post.builder()
                .id(1L)
                .titre("Irrigation tips")
                .contenu("Use drip irrigation.")
                .datePublication(LocalDateTime.now())
                .populaire(0)
                .userId(42L)
                .build();

        when(postRepository.save(any(Post.class))).thenReturn(saved);

        PostResponse response = postService.createPost(request, 42L);

        assertThat(response.id()).isEqualTo(1L);
        assertThat(response.userId()).isEqualTo(42L);
        assertThat(response.titre()).isEqualTo("Irrigation tips");
        verify(eventPublisher).publishPublicationCreated(any(PublicationCreatedEvent.class));
    }

    @Test
    void getPostById_whenNotFound_throws404() {
        when(postRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> postService.getPostById(99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void deletePost_whenNotOwnerAndNotAdmin_throwsForbidden() {
        Post post = Post.builder().id(1L).userId(10L).build();
        when(postRepository.findById(1L)).thenReturn(Optional.of(post));

        assertThatThrownBy(() -> postService.deletePost(1L, 99L, false))
                .isInstanceOf(ForbiddenOperationException.class);
        verify(postRepository, never()).delete(any());
    }

    @Test
    void likePost_whenAlreadyLiked_throwsConflict() {
        Post post = Post.builder().id(1L).userId(10L).populaire(0).build();
        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        when(likeRepository.existsByUserIdAndPostId(42L, 1L)).thenReturn(true);

        assertThatThrownBy(() -> postService.likePost(1L, 42L))
                .isInstanceOf(DuplicateResourceException.class);
    }

    @Test
    void addCommentaire_whenPostMissing_throwsNotFound() {
        when(postRepository.findById(1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> postService.addCommentaire(1L, new CommentaireRequest("Nice!", null), 42L))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
