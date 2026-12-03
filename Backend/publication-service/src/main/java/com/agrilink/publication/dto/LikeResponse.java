package com.agrilink.publication.dto;

public record LikeResponse(
        Long id,
        Boolean statut,
        Long userId,
        Long postId
) {
}
