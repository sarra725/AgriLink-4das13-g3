package tn.esprit.gestion_sante_des_cultures_service.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

@Schema(description = "Condition d'une règle : un symptôme d'une plante et son poids")
public record RuleConditionRequest(

        @Schema(description = "Id du lien plante-symptôme", example = "4")
        @NotNull(message = "l'id du lien plante-symptôme est obligatoire")
        Long plantSymptomId,

        @Schema(description = "Poids dans le score (> 0)", example = "3")
        @NotNull(message = "le poids est obligatoire")
        @Positive(message = "le poids doit être positif")
        Integer weight
) {
}
