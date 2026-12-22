package tn.esprit.gestion_sante_des_cultures_service.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import tn.esprit.gestion_sante_des_cultures_service.entity.enums.DiagnosisStatus;

import java.time.LocalDateTime;
import java.util.List;

@Schema(description = "Diagnostic renvoyé par l'API")
public record DiagnosisResponse(
        @Schema(example = "1") Long id,
        @Schema(example = "1") Long userId,
        @Schema(example = "1") Long farmId,
        @Schema(description = "Culture malade (exploitation-service), null si non précisée", example = "1") Long cultureId,
        @Schema(example = "1") Long plantId,
        @Schema(example = "Tomate") String plantName,
        @Schema(example = "COMPLETED") DiagnosisStatus status,
        @Schema(description = "Date d'exécution du diagnostic (null tant qu'il est IN_PROGRESS)") LocalDateTime diagnosedAt,
        String notes,
        LocalDateTime createdAt,
        @Schema(description = "Ids des symptômes observés", example = "[4, 1]") List<Long> observedSymptomIds,
        @Schema(description = "Maladies retenues, de la plus probable à la moins probable (vide si IN_PROGRESS)")
        List<DiagnosisResultResponse> results
) {
}
