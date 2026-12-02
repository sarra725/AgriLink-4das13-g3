package tn.esprit.gestion_sante_des_cultures_service.controller.admin;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import tn.esprit.gestion_sante_des_cultures_service.dto.DiseaseRuleRequest;
import tn.esprit.gestion_sante_des_cultures_service.dto.DiseaseRuleResponse;
import tn.esprit.gestion_sante_des_cultures_service.dto.RuleConditionRequest;
import tn.esprit.gestion_sante_des_cultures_service.service.DiseaseRuleService;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@Tag(name = "Admin - Règles de diagnostic", description = "Règles des maladies et leurs conditions")
public class AdminRuleController {

    private final DiseaseRuleService diseaseRuleService;

    // ---------- CRUD /api/admin/diseases/{id}/rules ----------

    @GetMapping("/diseases/{id}/rules")
    @Operation(summary = "Lister les règles d'une maladie")
    @ApiResponse(responseCode = "404", description = "Maladie introuvable",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public List<DiseaseRuleResponse> findAll(@Parameter(description = "Id de la maladie") @PathVariable Long id) {
        return diseaseRuleService.findByDisease(id);
    }

    @GetMapping("/diseases/{id}/rules/{ruleId}")
    @Operation(summary = "Consulter une règle d'une maladie")
    @ApiResponse(responseCode = "404", description = "Maladie ou règle introuvable",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public DiseaseRuleResponse findById(@PathVariable Long id, @PathVariable Long ruleId) {
        return diseaseRuleService.findById(id, ruleId);
    }

    @PostMapping("/diseases/{id}/rules")
    @Operation(summary = "Créer une règle pour une maladie",
            description = "La règle est créée sans condition : ajoutez-les avec POST /api/admin/rules/{id}/conditions.")
    @ApiResponse(responseCode = "201", description = "Règle créée")
    @ApiResponse(responseCode = "400", description = "Données invalides",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Maladie introuvable",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public ResponseEntity<DiseaseRuleResponse> create(@PathVariable Long id, @Valid @RequestBody DiseaseRuleRequest request) {
        DiseaseRuleResponse created = diseaseRuleService.create(id, request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{ruleId}").buildAndExpand(created.id()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/diseases/{id}/rules/{ruleId}")
    @Operation(summary = "Modifier une règle", description = "Les conditions ne changent pas.")
    @ApiResponse(responseCode = "400", description = "Données invalides",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Maladie ou règle introuvable",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public DiseaseRuleResponse update(@PathVariable Long id, @PathVariable Long ruleId,
                                      @Valid @RequestBody DiseaseRuleRequest request) {
        return diseaseRuleService.update(id, ruleId, request);
    }

    @DeleteMapping("/diseases/{id}/rules/{ruleId}")
    @Operation(summary = "Supprimer une règle et ses conditions")
    @ApiResponse(responseCode = "204", description = "Règle supprimée")
    @ApiResponse(responseCode = "404", description = "Maladie ou règle introuvable",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public ResponseEntity<Void> delete(@PathVariable Long id, @PathVariable Long ruleId) {
        diseaseRuleService.delete(id, ruleId);
        return ResponseEntity.noContent().build();
    }

    // ---------- conditions : /api/admin/rules/{id}/conditions ----------

    @PostMapping("/rules/{id}/conditions")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Ajouter une condition à une règle",
            description = "plantSymptomId = id de l'association plante-symptôme (voir GET /api/plants/{id}/symptoms). "
                    + "Toutes les conditions d'une règle doivent concerner la même plante.")
    @ApiResponse(responseCode = "201", description = "Condition ajoutée, règle renvoyée")
    @ApiResponse(responseCode = "400", description = "Données invalides ou symptôme d'une autre plante",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Règle ou symptôme de plante introuvable",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Symptôme déjà présent dans la règle",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public DiseaseRuleResponse addCondition(@Parameter(description = "Id de la règle") @PathVariable Long id,
                                            @Valid @RequestBody RuleConditionRequest request) {
        return diseaseRuleService.addCondition(id, request);
    }

    @DeleteMapping("/rules/{id}/conditions")
    @Operation(summary = "Retirer une condition d'une règle")
    @ApiResponse(responseCode = "200", description = "Condition retirée, règle renvoyée")
    @ApiResponse(responseCode = "404", description = "Règle introuvable ou condition absente",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public DiseaseRuleResponse removeCondition(@Parameter(description = "Id de la règle") @PathVariable Long id,
                                               @Parameter(description = "Id du symptôme de plante de la condition")
                                               @RequestParam Long plantSymptomId) {
        return diseaseRuleService.removeCondition(id, plantSymptomId);
    }
}
