package tn.esprit.gestion_sante_des_cultures_service.controller.farmer;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.*;
import tn.esprit.gestion_sante_des_cultures_service.dto.PlantResponse;
import tn.esprit.gestion_sante_des_cultures_service.dto.PlantSymptomResponse;
import tn.esprit.gestion_sante_des_cultures_service.service.PlantService;
import tn.esprit.gestion_sante_des_cultures_service.service.PlantSymptomService;

import java.util.List;

@RestController
@RequestMapping("/api/plants")
@RequiredArgsConstructor
@Tag(name = "Agriculteur - Plantes", description = "Plantes disponibles et questionnaire de symptômes")
public class PlantController {

    private final PlantService plantService;
    private final PlantSymptomService plantSymptomService;

    @GetMapping
    @Operation(summary = "Lister les plantes actives")
    public List<PlantResponse> findAll() {
        return plantService.search(true);
    }

    @GetMapping("/{id}/symptoms")
    @Operation(summary = "Symptômes d'une plante (questionnaire)",
            description = "Symptômes actifs, dans l'ordre d'affichage. Cochez-les avec POST /api/diagnoses/{id}/answers.")
    @ApiResponse(responseCode = "200", description = "Questionnaire de la plante")
    @ApiResponse(responseCode = "404", description = "Plante introuvable ou désactivée",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public List<PlantSymptomResponse> symptoms(@PathVariable Long id) {
        return plantSymptomService.questionnaire(id);
    }
}
