package tn.esprit.gestion_sante_des_cultures_service.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;

@Schema(description = "Plante renvoyée par l'API")
public record PlantResponse(
        @Schema(example = "1") Long id,
        @Schema(example = "Tomate") String name,
        @Schema(example = "Solanum lycopersicum") String scientificName,
        String description,
        @Schema(example = "Solanaceae") String family,
        @Schema(example = "Roma") String variety,
        String imageUrl,
        @Schema(example = "true") Boolean active,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
