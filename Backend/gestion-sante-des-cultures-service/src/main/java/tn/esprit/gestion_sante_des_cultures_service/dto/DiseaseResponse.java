package tn.esprit.gestion_sante_des_cultures_service.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.util.List;

@Schema(description = "Maladie renvoyée par l'API")
public record DiseaseResponse(
        @Schema(example = "1") Long id,
        @Schema(example = "Mildiou") String name,
        @Schema(example = "Phytophthora infestans") String scientificName,
        String description,
        String symptomsDescription,
        String causes,
        String prevention,
        String imageUrl,
        @Schema(example = "true") Boolean active,
        @Schema(description = "Traitements conseillés") List<TreatmentResponse> treatments,
        @Schema(description = "Nombre de règles de diagnostic", example = "2") int nombreRegles
) {
}
