package com.agrilink.publication.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PostRequest(
        @NotBlank(message = "titre is required")
        @Size(max = 255, message = "titre must not exceed 255 characters")
        String titre,

        @NotBlank(message = "contenu is required")
        String contenu
) {
}
