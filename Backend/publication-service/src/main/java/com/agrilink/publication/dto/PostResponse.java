package com.agrilink.publication.dto;

import java.time.LocalDateTime;

public record PostResponse(
        Long id,
        String titre,
        String contenu,
        LocalDateTime datePublication,
        int populaire,
        Long userId,
        long commentairesCount,
        long likesCount,
        long favorisCount
) {
}
