package tn.esprit.gestion_sante_des_cultures_service.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;

@Schema(description = "Un symptôme observé par l'agriculteur (il doit faire partie du questionnaire de la plante)")
public record DiagnosisAnswerRequest(

        @Schema(description = "Id du symptôme observé", example = "4")
        @NotNull(message = "l'id du symptôme est obligatoire")
        Long symptomId
) {
}
