package com.agrilink.publication.dto;

import java.time.LocalDateTime;
import java.util.List;

public record PostResponse(
        Long id,
        String titre,
        String contenu,
        LocalDateTime datePublication,
        LocalDateTime dateModification,
        boolean modifie,
        boolean brouillon,
        int populaire,
        long vues,
        Long userId,
        String authorSubject,
        String authorName,
        String authorRole,
        String categorie,
        String hashtags,
        List<String> images,
        Long meilleureReponseId,
        String moderationStatus,
        long commentairesCount,
        long likesCount,
        long favorisCount,
        double popularityScore
) {
}
