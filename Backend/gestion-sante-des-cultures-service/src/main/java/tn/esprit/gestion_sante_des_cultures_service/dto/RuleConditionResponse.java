package tn.esprit.gestion_sante_des_cultures_service.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Condition d'une règle")
public record RuleConditionResponse(
        @Schema(example = "1") Long id,
        @Schema(example = "4") Long plantSymptomId,
        @Schema(example = "4") Long symptomId,
        @Schema(example = "Duvet blanc sous les feuilles") String symptomName,
        @Schema(example = "3") Integer weight
) {
}
