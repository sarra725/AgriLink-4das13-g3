package com.agrilink.publication.controller;

import com.agrilink.publication.common.exception.DuplicateResourceException;
import com.agrilink.publication.common.exception.ForbiddenOperationException;
import com.agrilink.publication.common.exception.ResourceNotFoundException;
import com.agrilink.publication.dto.CommentaireResponse;
import com.agrilink.publication.dto.FavorisResponse;
import com.agrilink.publication.dto.LikeResponse;
import com.agrilink.publication.dto.PostResponse;
import com.agrilink.publication.security.SecurityConfig;
import com.agrilink.publication.service.PostService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(PostController.class)
@Import(SecurityConfig.class)
class PostControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private PostService postService;

    @MockitoBean
    private com.agrilink.publication.service.IntelligenceService intelligenceService;

    @Test
    void createPost_returns201() throws Exception {
        PostResponse response = new PostResponse(1L, "Titre", "Contenu", LocalDateTime.now(), null, false, false, 0, 0L, 7L, "7", "Membre #7", "AGRICULTEUR", "Irrigation", "#Irrigation", List.of(), null, "APPROVED", 0, 0, 0, 0.0);
        when(postService.createPost(any(), eq(7L))).thenReturn(response);

        mockMvc.perform(post("/posts")
                        .header("X-User-Id", "7")
                        .header("X-User-Roles", "AGRICULTEUR")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"titre\":\"Titre\",\"contenu\":\"Contenu\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1L))
                .andExpect(jsonPath("$.userId").value(7L));
    }

    @Test
    void createPost_invalidBody_returns400() throws Exception {
        mockMvc.perform(post("/posts")
                        .header("X-User-Id", "7")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"titre\":\"\",\"contenu\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.titre").exists());
    }

    @Test
    void getPosts_returns200() throws Exception {
        PostResponse response = new PostResponse(1L, "Titre", "Contenu", LocalDateTime.now(), null, false, false, 0, 0L, 7L, "7", "Membre #7", "AGRICULTEUR", "Irrigation", "#Irrigation", List.of(), null, "APPROVED", 2, 3, 1, 13.0);
        when(postService.getPosts(any(Pageable.class))).thenReturn(new PageImpl<>(List.of(response)));

        mockMvc.perform(get("/posts"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(1L));
    }

    @Test
    void getPostById_notFound_returns404() throws Exception {
        when(postService.getPostById(99L)).thenThrow(new ResourceNotFoundException("Post not found"));

        mockMvc.perform(get("/posts/99"))
                .andExpect(status().isNotFound());
    }

    @Test
    void addCommentaire_returns201() throws Exception {
        CommentaireResponse response = new CommentaireResponse(10L, "Great post", LocalDateTime.now(), 7L, "7", "Membre #7", 1L, null, 0, false);
        when(postService.addCommentaire(eq(1L), any(), eq(7L))).thenReturn(response);

        mockMvc.perform(post("/posts/1/commentaires")
                        .header("X-User-Id", "7")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"contenu\":\"Great post\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(10L));
    }

    @Test
    void likePost_duplicate_returns409() throws Exception {
        when(postService.likePost(1L, 7L)).thenThrow(new DuplicateResourceException("Already liked"));

        mockMvc.perform(post("/posts/1/likes")
                        .header("X-User-Id", "7"))
                .andExpect(status().isConflict());
    }

    @Test
    void addFavoris_returns201() throws Exception {
        FavorisResponse response = new FavorisResponse(5L, LocalDateTime.now(), 7L, 1L);
        when(postService.addFavoris(1L, 7L)).thenReturn(response);

        mockMvc.perform(post("/posts/1/favoris")
                        .header("X-User-Id", "7"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(5L));
    }

    @Test
    void deletePost_forbidden_returns403() throws Exception {
        doThrow(new ForbiddenOperationException("Forbidden")).when(postService).deletePost(1L, 99L, false);

        mockMvc.perform(delete("/posts/1")
                        .header("X-User-Id", "99")
                        .header("X-User-Roles", "CLIENT"))
                .andExpect(status().isForbidden());
    }
}
