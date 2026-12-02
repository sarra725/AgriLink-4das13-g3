package tn.esprit.gestion_sante_des_cultures_service.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.Set;

@Schema(description = "Données pour créer ou modifier une maladie")
public record DiseaseRequest(

        @Schema(description = "Nom de la maladie (unique)", example = "Mildiou")
        @NotBlank(message = "le nom est obligatoire")
        @Size(max = 150, message = "le nom doit faire au plus 150 caractères")
        String name,

        @Schema(example = "Phytophthora infestans")
        @Size(max = 150, message = "le nom scientifique doit faire au plus 150 caractères")
        String scientificName,

        String description,

        @Schema(description = "Description des symptômes de la maladie")
        String symptomsDescription,

        String causes,

        String prevention,

        @Size(max = 500, message = "l'URL de l'image doit faire au plus 500 caractères")
        String imageUrl,

        @Schema(description = "true par défaut ; false = maladie désactivée", example = "true")
        Boolean active,

        @Schema(description = "Ids des traitements recommandés (table disease_treatment). " +
                "En modification : remplace la liste ; absent (null) = liste inchangée.", example = "[1, 2]")
        Set<Long> treatmentIds
) {
}
