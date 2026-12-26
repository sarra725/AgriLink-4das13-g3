package com.agrilink.publication.controller;

import com.agrilink.publication.dto.*;
import com.agrilink.publication.service.PostService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/posts")
@RequiredArgsConstructor
public class PostController {

    private final PostService postService;
    private final com.agrilink.publication.service.IntelligenceService intelligenceService;

    @GetMapping("/trending")
    public ResponseEntity<java.util.List<PostResponse>> getTrendingPosts() {
        return ResponseEntity.ok(postService.getTrendingPosts());
    }

    @GetMapping("/{id}/similar")
    public ResponseEntity<java.util.List<PostResponse>> getSimilarPosts(@PathVariable Long id) {
        return ResponseEntity.ok(postService.getSimilarPosts(id));
    }

    @GetMapping("/stats")
    public ResponseEntity<java.util.Map<String, Object>> getStats() {
        return ResponseEntity.ok(postService.getDashboardStats());
    }

    @PostMapping("/ai/suggest-hashtags")
    public ResponseEntity<java.util.List<String>> suggestHashtags(@RequestBody java.util.Map<String, String> body) {
        return ResponseEntity.ok(intelligenceService.suggestHashtags(body.getOrDefault("text", "")));
    }

    @PostMapping
    public ResponseEntity<PostResponse> createPost(
            @Valid @RequestBody PostRequest request,
            Authentication authentication) {
        Long userId = extractUserId(authentication);
        return ResponseEntity.status(HttpStatus.CREATED).body(postService.createPost(request, userId));
    }

    @GetMapping
    public ResponseEntity<Page<PostResponse>> getPosts(
            @PageableDefault(size = 10, sort = "datePublication", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(postService.getPosts(pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PostResponse> getPostById(@PathVariable Long id) {
        return ResponseEntity.ok(postService.getPostById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<PostResponse> updatePost(
            @PathVariable Long id,
            @Valid @RequestBody PostRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(postService.updatePost(id, request, extractUserId(authentication), isAdmin(authentication)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePost(
            @PathVariable Long id,
            Authentication authentication) {
        postService.deletePost(id, extractUserId(authentication), isAdmin(authentication));
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/commentaires")
    public ResponseEntity<java.util.List<CommentaireResponse>> getCommentaires(@PathVariable Long id) {
        return ResponseEntity.ok(postService.getCommentaires(id));
    }

    @PostMapping("/{id}/commentaires")
    public ResponseEntity<CommentaireResponse> addCommentaire(
            @PathVariable Long id,
            @Valid @RequestBody CommentaireRequest request,
            Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(postService.addCommentaire(id, request, extractUserId(authentication)));
    }

    @PutMapping("/{id}/commentaires/{commentaireId}")
    public ResponseEntity<CommentaireResponse> updateCommentaire(
            @PathVariable Long id,
            @PathVariable Long commentaireId,
            @Valid @RequestBody CommentaireRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(postService.updateCommentaire(
                id, commentaireId, request, extractUserId(authentication), isAdmin(authentication)));
    }

    @DeleteMapping("/{id}/commentaires/{commentaireId}")
    public ResponseEntity<Void> deleteCommentaire(
            @PathVariable Long id,
            @PathVariable Long commentaireId,
            Authentication authentication) {
        postService.deleteCommentaire(id, commentaireId, extractUserId(authentication), isAdmin(authentication));
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/likes")
    public ResponseEntity<LikeResponse> likePost(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(postService.likePost(id, extractUserId(authentication)));
    }

    @DeleteMapping("/{id}/likes")
    public ResponseEntity<Void> unlikePost(
            @PathVariable Long id,
            Authentication authentication) {
        postService.unlikePost(id, extractUserId(authentication));
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/favoris")
    public ResponseEntity<FavorisResponse> addFavoris(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(postService.addFavoris(id, extractUserId(authentication)));
    }

    @DeleteMapping("/{id}/favoris")
    public ResponseEntity<Void> removeFavoris(
            @PathVariable Long id,
            Authentication authentication) {
        postService.removeFavoris(id, extractUserId(authentication));
        return ResponseEntity.noContent().build();
    }

    private Long extractUserId(Authentication authentication) {
        if (authentication == null || authentication.getPrincipal() == null) {
            return com.agrilink.publication.config.DataInitializer.DEFAULT_USER_ID;
        }
        return (Long) authentication.getPrincipal();
    }

    private boolean isAdmin(Authentication authentication) {
        if (authentication == null) {
            return false;
        }
        return authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMINISTRATEUR".equals(a.getAuthority()));
    }
}
