package tn.esprit.gestion_sante_des_cultures_service.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.util.List;

@Schema(description = "Maladie suspectée par un diagnostic")
public record DiagnosisResultResponse(
        @Schema(example = "1") Long id,
        @Schema(example = "1") Long diseaseId,
        @Schema(example = "Mildiou") String diseaseName,
        @Schema(description = "Score de confiance (0-100)", example = "83.33") Double matchPercentage,
        @Schema(description = "Nombre de conditions remplies", example = "2") Integer matchedCount,
        @Schema(description = "Nombre de conditions de la règle", example = "3") Integer totalCount,
        @Schema(description = "Pourquoi la maladie a été retenue") String explanation,
        @Schema(description = "Traitements et prévention conseillés") String recommendation,
        @Schema(description = "Résultat confirmé par l'agriculteur", example = "false") Boolean confirmed,
        List<TreatmentResponse> treatments
) {
}
