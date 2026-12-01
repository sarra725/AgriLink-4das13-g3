package tn.esprit.gestion_sante_des_cultures_service.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import tn.esprit.gestion_sante_des_cultures_service.entity.enums.TreatmentType;

@Schema(description = "Données pour créer ou modifier un traitement")
public record TreatmentRequest(

        @Schema(example = "Bouillie bordelaise")
        @NotBlank(message = "le nom est obligatoire")
        @Size(max = 150, message = "le nom doit faire au plus 150 caractères")
        String name,

        String description,

        @Schema(example = "CHEMICAL")
        @NotNull(message = "le type de traitement est obligatoire")
        TreatmentType treatmentType,

        @Schema(example = "Pulvériser sur l'ensemble du feuillage.")
        String instructions,

        @Schema(example = "20 g/L")
        @Size(max = 255, message = "le dosage doit faire au plus 255 caractères")
        String dosage,

        @Schema(example = "Tous les 10 jours")
        @Size(max = 255, message = "la fréquence doit faire au plus 255 caractères")
        String frequency,

        @Schema(example = "3 semaines")
        @Size(max = 255, message = "la durée doit faire au plus 255 caractères")
        String duration,

        String precautions,

        @Schema(description = "true par défaut", example = "true")
        Boolean active
) {
}
