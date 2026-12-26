package com.agrilink.publication.dto;

import java.time.LocalDateTime;

public record CommentaireResponse(
        Long id,
        String contenu,
        LocalDateTime dateCommentaire,
        Long userId,
        String authorSubject,
        String authorName,
        Long postId,
        Long parentId,
        int likesCount,
        boolean modifie
) {
}
