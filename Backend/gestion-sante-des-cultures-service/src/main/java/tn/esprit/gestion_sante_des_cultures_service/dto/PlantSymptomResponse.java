package tn.esprit.gestion_sante_des_cultures_service.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Symptôme observable sur une plante (question du questionnaire)")
public record PlantSymptomResponse(
        @Schema(description = "Id du lien plante-symptôme", example = "1") Long id,
        @Schema(example = "1") Long plantId,
        @Schema(example = "Tomate") String plantName,
        @Schema(example = "1") Long symptomId,
        @Schema(example = "Taches brunes sur les feuilles") String symptomName,
        String symptomDescription,
        @Schema(example = "1") Integer displayOrder,
        String helpText,
        @Schema(example = "true") Boolean active
) {
}
