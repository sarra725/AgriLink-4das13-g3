package tn.esprit.gestion_sante_des_cultures_service.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import tn.esprit.gestion_sante_des_cultures_service.entity.enums.MatchType;

/**
 * Règle de diagnostic d'une maladie (la maladie vient de l'URL /api/admin/diseases/{id}/rules).
 * Les conditions s'ajoutent ensuite avec POST /api/admin/rules/{id}/conditions.
 */
@Schema(description = "Données pour créer ou modifier une règle de diagnostic")
public record DiseaseRuleRequest(

        @Schema(example = "Mildiou de la tomate")
        @NotBlank(message = "le nom est obligatoire")
        @Size(max = 150, message = "le nom doit faire au plus 150 caractères")
        String name,

        @Schema(example = "Au moins un symptôme du mildiou, score pondéré >= 50 %.")
        String description,

        @Schema(description = "ALL = toutes les conditions, ANY = au moins une", example = "ANY")
        @NotNull(message = "le type de correspondance est obligatoire")
        MatchType matchType,

        @Schema(description = "À pourcentage égal, la plus petite valeur passe en premier", example = "1")
        @NotNull(message = "la priorité est obligatoire")
        @PositiveOrZero(message = "la priorité doit être positive ou nulle")
        Integer priority,

        @Schema(description = "Pourcentage minimal (0-100) pour retenir la maladie", example = "50")
        @NotNull(message = "le pourcentage minimal est obligatoire")
        @DecimalMin(value = "0", message = "le pourcentage minimal doit être entre 0 et 100")
        @DecimalMax(value = "100", message = "le pourcentage minimal doit être entre 0 et 100")
        Double minMatchPercentage,

        @Schema(description = "true par défaut", example = "true")
        Boolean active
) {
}
