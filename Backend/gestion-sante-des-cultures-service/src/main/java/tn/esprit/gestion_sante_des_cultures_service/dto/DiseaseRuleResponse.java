package tn.esprit.gestion_sante_des_cultures_service.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import tn.esprit.gestion_sante_des_cultures_service.entity.enums.MatchType;

import java.util.List;

@Schema(description = "Règle de diagnostic renvoyée par l'API")
public record DiseaseRuleResponse(
        @Schema(example = "1") Long id,
        @Schema(example = "1") Long diseaseId,
        @Schema(example = "Mildiou") String diseaseName,
        @Schema(description = "Plante déduite des conditions", example = "1") Long plantId,
        @Schema(example = "Tomate") String plantName,
        @Schema(example = "Mildiou de la tomate") String name,
        String description,
        @Schema(example = "ANY") MatchType matchType,
        @Schema(example = "1") Integer priority,
        @Schema(example = "50") Double minMatchPercentage,
        @Schema(example = "true") Boolean active,
        List<RuleConditionResponse> conditions
) {
}
