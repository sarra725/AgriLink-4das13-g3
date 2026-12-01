package tn.esprit.gestion_sante_des_cultures_service.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Schema(description = "Données pour créer ou modifier un symptôme")
public record SymptomRequest(

        @Schema(description = "Nom du symptôme (unique)", example = "Taches brunes sur les feuilles")
        @NotBlank(message = "le nom est obligatoire")
        @Size(max = 150, message = "le nom doit faire au plus 150 caractères")
        String name,

        @Schema(example = "Taches brun foncé, souvent entourées d'un halo jaune.")
        String description,

        @Size(max = 500, message = "l'URL de l'image doit faire au plus 500 caractères")
        String imageUrl,

        @Schema(description = "true par défaut", example = "true")
        Boolean active
) {
}
