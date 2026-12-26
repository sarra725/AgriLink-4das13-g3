package com.agrilink.publication.dto;

import jakarta.validation.constraints.NotBlank;

public record CommentaireRequest(
        @NotBlank(message = "contenu is required")
        String contenu,
        Long parentId
) {
}
