package tn.esprit.gestion_sante_des_cultures_service.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;

@Schema(description = "Symptôme renvoyé par l'API")
public record SymptomResponse(
        @Schema(example = "1") Long id,
        @Schema(example = "Taches brunes sur les feuilles") String name,
        String description,
        String imageUrl,
        @Schema(example = "true") Boolean active,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
