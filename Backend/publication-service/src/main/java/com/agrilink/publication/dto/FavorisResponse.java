package com.agrilink.publication.dto;

import java.time.LocalDateTime;

public record FavorisResponse(
        Long id,
        LocalDateTime dateAjout,
        Long userId,
        Long postId
) {
}
