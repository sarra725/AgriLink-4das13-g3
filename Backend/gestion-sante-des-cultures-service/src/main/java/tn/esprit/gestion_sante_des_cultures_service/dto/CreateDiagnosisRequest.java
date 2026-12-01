package tn.esprit.gestion_sante_des_cultures_service.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@Schema(description = "Démarrer un diagnostic pour une plante (statut IN_PROGRESS)")
public record CreateDiagnosisRequest(

        @Schema(description = "Id de l'agriculteur (géré par le microservice des utilisateurs)", example = "1")
        @NotNull(message = "l'id de l'utilisateur est obligatoire")
        Long userId,

        @Schema(description = "Id de l'exploitation (gérée par un autre microservice)", example = "1")
        @NotNull(message = "l'id de l'exploitation est obligatoire")
        Long farmId,

        @Schema(description = "Id de la plante à diagnostiquer", example = "1")
        @NotNull(message = "l'id de la plante est obligatoire")
        Long plantId,

        @Schema(example = "Plants du fond de la serre")
        @Size(max = 2000, message = "les notes doivent faire au plus 2000 caractères")
        String notes
) {
}
