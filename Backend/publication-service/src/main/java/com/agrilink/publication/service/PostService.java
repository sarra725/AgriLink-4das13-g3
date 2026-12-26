package com.agrilink.publication.service;

import com.agrilink.publication.common.exception.DuplicateResourceException;
import com.agrilink.publication.common.exception.ForbiddenOperationException;
import com.agrilink.publication.common.exception.ResourceNotFoundException;
import com.agrilink.publication.dto.*;
import com.agrilink.publication.entity.Commentaire;
import com.agrilink.publication.entity.Favoris;
import com.agrilink.publication.entity.Like;
import com.agrilink.publication.entity.Post;
import com.agrilink.publication.mapper.PublicationMapper;
import com.agrilink.publication.messaging.PublicationCreatedEvent;
import com.agrilink.publication.messaging.PublicationEventPublisher;
import com.agrilink.publication.repository.CommentaireRepository;
import com.agrilink.publication.repository.FavorisRepository;
import com.agrilink.publication.repository.LikeRepository;
import com.agrilink.publication.repository.ModerationReportRepository;
import com.agrilink.publication.repository.PostRepository;
import com.agrilink.publication.repository.UserReputationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class PostService {

    private final PostRepository postRepository;
    private final CommentaireRepository commentaireRepository;
    private final LikeRepository likeRepository;
    private final FavorisRepository favorisRepository;
    private final UserReputationRepository reputationRepository;
    private final ModerationReportRepository reportRepository;
    private final PublicationMapper mapper;
    private final PublicationEventPublisher eventPublisher;
    private final NotificationService notificationService;
    private final IntelligenceService intelligenceService;

    @Transactional
    public PostResponse createPost(PostRequest request, Long userId) {
        String categorie = (request.categorie() != null && !request.categorie().isBlank())
                ? request.categorie()
                : intelligenceService.classifyCategory(request.titre() + " " + request.contenu());
        String status = intelligenceService.isToxicOrSpam(request.titre() + " " + request.contenu())
                ? "PENDING"
                : "APPROVED";

        Post post = Post.builder()
                .titre(request.titre())
                .contenu(request.contenu())
                .categorie(categorie)
                .hashtags(request.hashtags())
                .images(request.images() != null ? new java.util.ArrayList<>(request.images()) : new java.util.ArrayList<>())
                .brouillon(Boolean.TRUE.equals(request.brouillon()))
                .moderationStatus(status)
                .datePublication(LocalDateTime.now())
                .populaire(0)
                .userId(userId)
                .authorSubject(String.valueOf(userId))
                .build();

        Post saved = postRepository.save(post);
        log.info("Created post id={} by userId={}", saved.getId(), userId);

        if (!saved.isBrouillon()) {
            awardReputation(String.valueOf(userId), "Membre #" + userId, 5);
            eventPublisher.publishPublicationCreated(new PublicationCreatedEvent(
                    saved.getId(),
                    saved.getUserId(),
                    saved.getTitre(),
                    saved.getDatePublication()
            ));
        }

        return mapper.toPostResponse(saved, 0L, 0L, 0L);
    }

    @Transactional(readOnly = true)
    public Page<PostResponse> getPosts(Pageable pageable) {
        return postRepository.findAll(pageable).map(this::toResponseWithCounts);
    }

    @Transactional(readOnly = true)
    public PostResponse getPostById(Long id) {
        Post post = findPostOrThrow(id);
        return toResponseWithCounts(post);
    }

    @Transactional
    public PostResponse updatePost(Long id, PostRequest request, Long userId, boolean isAdmin) {
        Post post = findPostOrThrow(id);
        checkOwnership(post.getUserId(), userId, isAdmin, "post");

        post.setTitre(request.titre());
        post.setContenu(request.contenu());
        Post updated = postRepository.save(post);
        return toResponseWithCounts(updated);
    }

    @Transactional
    public void deletePost(Long id, Long userId, boolean isAdmin) {
        Post post = findPostOrThrow(id);
        checkOwnership(post.getUserId(), userId, isAdmin, "post");
        postRepository.delete(post);
        log.info("Deleted post id={} by userId={}", id, userId);
    }

    @Transactional(readOnly = true)
    public java.util.List<CommentaireResponse> getCommentaires(Long postId) {
        findPostOrThrow(postId);
        return commentaireRepository.findByPostIdOrderByDateCommentaireDesc(postId)
                .stream()
                .map(mapper::toCommentaireResponse)
                .toList();
    }

    @Transactional
    public CommentaireResponse addCommentaire(Long postId, CommentaireRequest request, Long userId) {
        Post post = findPostOrThrow(postId);
        Commentaire commentaire = Commentaire.builder()
                .contenu(request.contenu())
                .dateCommentaire(LocalDateTime.now())
                .userId(userId)
                .post(post)
                .build();
        Commentaire saved = commentaireRepository.save(commentaire);
        return mapper.toCommentaireResponse(saved);
    }

    @Transactional
    public CommentaireResponse updateCommentaire(Long postId, Long commentaireId, CommentaireRequest request, Long userId, boolean isAdmin) {
        findPostOrThrow(postId);
        Commentaire commentaire = commentaireRepository.findById(commentaireId)
                .filter(c -> c.getPost().getId().equals(postId))
                .orElseThrow(() -> new ResourceNotFoundException("Commentaire not found with id: " + commentaireId));
        checkOwnership(commentaire.getUserId(), userId, isAdmin, "commentaire");

        commentaire.setContenu(request.contenu());
        return mapper.toCommentaireResponse(commentaireRepository.save(commentaire));
    }

    @Transactional
    public void deleteCommentaire(Long postId, Long commentaireId, Long userId, boolean isAdmin) {
        findPostOrThrow(postId);
        Commentaire commentaire = commentaireRepository.findById(commentaireId)
                .filter(c -> c.getPost().getId().equals(postId))
                .orElseThrow(() -> new ResourceNotFoundException("Commentaire not found with id: " + commentaireId));
        checkOwnership(commentaire.getUserId(), userId, isAdmin, "commentaire");
        commentaireRepository.delete(commentaire);
    }

    @Transactional
    public LikeResponse likePost(Long postId, Long userId) {
        Post post = findPostOrThrow(postId);
        if (likeRepository.existsByUserIdAndPostId(userId, postId)) {
            throw new DuplicateResourceException("User has already liked post " + postId);
        }
        Like like = Like.builder()
                .statut(Boolean.TRUE)
                .userId(userId)
                .post(post)
                .build();
        Like saved = likeRepository.save(like);
        post.setPopulaire(post.getPopulaire() + 1);
        postRepository.save(post);
        return mapper.toLikeResponse(saved);
    }

    @Transactional
    public void unlikePost(Long postId, Long userId) {
        Post post = findPostOrThrow(postId);
        Like like = likeRepository.findByUserIdAndPostId(userId, postId)
                .orElseThrow(() -> new ResourceNotFoundException("Like not found for post " + postId));
        likeRepository.delete(like);
        post.setPopulaire(Math.max(0, post.getPopulaire() - 1));
        postRepository.save(post);
    }

    @Transactional
    public FavorisResponse addFavoris(Long postId, Long userId) {
        Post post = findPostOrThrow(postId);
        if (favorisRepository.existsByUserIdAndPostId(userId, postId)) {
            throw new DuplicateResourceException("Post " + postId + " is already in user's favorites");
        }
        Favoris favoris = Favoris.builder()
                .dateAjout(LocalDateTime.now())
                .userId(userId)
                .post(post)
                .build();
        return mapper.toFavorisResponse(favorisRepository.save(favoris));
    }

    @Transactional
    public void removeFavoris(Long postId, Long userId) {
        findPostOrThrow(postId);
        Favoris favoris = favorisRepository.findByUserIdAndPostId(userId, postId)
                .orElseThrow(() -> new ResourceNotFoundException("Favoris not found for post " + postId));
        favorisRepository.delete(favoris);
    }

    private void awardReputation(String subject, String displayName, int points) {
        com.agrilink.publication.entity.UserReputation rep = reputationRepository.findByUserSubject(subject)
                .orElseGet(() -> com.agrilink.publication.entity.UserReputation.builder()
                        .userSubject(subject)
                        .displayName(displayName)
                        .points(0)
                        .badge("Nouveau membre")
                        .build());
        rep.addPoints(points);
        reputationRepository.save(rep);
    }

    @Transactional(readOnly = true)
    public java.util.List<PostResponse> getTrendingPosts() {
        return postRepository.findAll().stream()
                .filter(p -> !p.isBrouillon())
                .map(this::toResponseWithCounts)
                .sorted((a, b) -> Double.compare(b.popularityScore(), a.popularityScore()))
                .limit(10)
                .toList();
    }

    @Transactional(readOnly = true)
    public java.util.List<PostResponse> getSimilarPosts(Long postId) {
        Post target = findPostOrThrow(postId);
        return intelligenceService.findSimilarPosts(target, postRepository.findAll(), 5)
                .stream()
                .map(this::toResponseWithCounts)
                .toList();
    }

    @Transactional(readOnly = true)
    public java.util.Map<String, Object> getDashboardStats() {
        var allPosts = postRepository.findAll();
        long totalPosts = allPosts.size();
        long totalComments = commentaireRepository.count();
        long totalLikes = likeRepository.count();
        long totalFavoris = favorisRepository.count();
        var byCategory = allPosts.stream()
                .collect(java.util.stream.Collectors.groupingBy(
                        p -> p.getCategorie() != null ? p.getCategorie() : "Autres",
                        java.util.stream.Collectors.counting()
                ));
        var topContributors = reputationRepository.findTop5ByOrderByPointsDesc();
        return java.util.Map.of(
                "totalPosts", totalPosts,
                "totalComments", totalComments,
                "totalLikes", totalLikes,
                "totalFavoris", totalFavoris,
                "byCategory", byCategory,
                "topContributors", topContributors
        );
    }

    private Post findPostOrThrow(Long id) {
        return postRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Post not found with id: " + id));
    }

    private void checkOwnership(Long ownerId, Long currentUserId, boolean isAdmin, String resourceName) {
        if (!isAdmin && !ownerId.equals(currentUserId)) {
            throw new ForbiddenOperationException("You are not allowed to modify this " + resourceName);
        }
    }

    private PostResponse toResponseWithCounts(Post post) {
        long commentairesCount = commentaireRepository.countByPostId(post.getId());
        long likesCount = likeRepository.countByPostIdAndStatutTrue(post.getId());
        long favorisCount = favorisRepository.countByPostId(post.getId());
        return mapper.toPostResponse(post, commentairesCount, likesCount, favorisCount);
    }
}
