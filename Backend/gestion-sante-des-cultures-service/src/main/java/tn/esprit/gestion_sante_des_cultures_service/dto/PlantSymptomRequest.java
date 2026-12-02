package tn.esprit.gestion_sante_des_cultures_service.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

@Schema(description = "Associer un symptôme à une plante (une question du questionnaire)")
public record PlantSymptomRequest(

        @Schema(description = "Id du symptôme", example = "1")
        @NotNull(message = "l'id du symptôme est obligatoire")
        Long symptomId,

        @Schema(description = "Ordre d'affichage dans le questionnaire", example = "1")
        @PositiveOrZero(message = "l'ordre d'affichage doit être positif ou nul")
        Integer displayOrder,

        @Schema(description = "Aide pour l'agriculteur", example = "Observez les feuilles du bas de la plante.")
        String helpText
) {
}
