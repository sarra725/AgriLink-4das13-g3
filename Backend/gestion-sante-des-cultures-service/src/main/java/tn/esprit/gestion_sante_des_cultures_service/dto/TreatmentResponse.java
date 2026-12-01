package tn.esprit.gestion_sante_des_cultures_service.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import tn.esprit.gestion_sante_des_cultures_service.entity.enums.TreatmentType;

@Schema(description = "Traitement renvoyé par l'API")
public record TreatmentResponse(
        @Schema(example = "1") Long id,
        @Schema(example = "Bouillie bordelaise") String name,
        String description,
        @Schema(example = "CHEMICAL") TreatmentType treatmentType,
        String instructions,
        String dosage,
        String frequency,
        String duration,
        String precautions,
        @Schema(example = "true") Boolean active
) {
}
