package tn.esprit.gestion_sante_des_cultures_service.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Schema(description = "Données pour créer ou modifier une plante")
public record PlantRequest(

        @Schema(description = "Nom de la plante (unique)", example = "Tomate")
        @NotBlank(message = "le nom est obligatoire")
        @Size(max = 150, message = "le nom doit faire au plus 150 caractères")
        String name,

        @Schema(example = "Solanum lycopersicum")
        @Size(max = 150, message = "le nom scientifique doit faire au plus 150 caractères")
        String scientificName,

        @Schema(example = "Culture maraîchère de plein champ et sous serre.")
        String description,

        @Schema(example = "Solanaceae")
        @Size(max = 100, message = "la famille doit faire au plus 100 caractères")
        String family,

        @Schema(example = "Roma")
        @Size(max = 100, message = "la variété doit faire au plus 100 caractères")
        String variety,

        @Schema(example = "https://exemple.com/tomate.jpg")
        @Size(max = 500, message = "l'URL de l'image doit faire au plus 500 caractères")
        String imageUrl,

        @Schema(description = "Plante visible par les agriculteurs (true par défaut)", example = "true")
        Boolean active
) {
}
