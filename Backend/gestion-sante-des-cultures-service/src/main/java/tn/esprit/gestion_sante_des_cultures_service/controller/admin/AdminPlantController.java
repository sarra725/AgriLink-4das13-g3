package tn.esprit.gestion_sante_des_cultures_service.controller.admin;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import tn.esprit.gestion_sante_des_cultures_service.dto.PlantRequest;
import tn.esprit.gestion_sante_des_cultures_service.dto.PlantResponse;
import tn.esprit.gestion_sante_des_cultures_service.dto.PlantSymptomRequest;
import tn.esprit.gestion_sante_des_cultures_service.dto.PlantSymptomResponse;
import tn.esprit.gestion_sante_des_cultures_service.service.PlantService;
import tn.esprit.gestion_sante_des_cultures_service.service.PlantSymptomService;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/admin/plants")
@RequiredArgsConstructor
@Tag(name = "Admin - Plantes", description = "Gestion des plantes et des symptômes associés")
public class AdminPlantController {

    private final PlantService plantService;
    private final PlantSymptomService plantSymptomService;

    @GetMapping
    @Operation(summary = "Lister les plantes", description = "Filtre optionnel : active=true ou active=false.")
    public List<PlantResponse> findAll(@Parameter(description = "true = actives, false = désactivées")
                                       @RequestParam(required = false) Boolean active) {
        return plantService.search(active);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consulter une plante")
    @ApiResponse(responseCode = "200", description = "Plante trouvée")
    @ApiResponse(responseCode = "404", description = "Plante introuvable",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public PlantResponse findById(@Parameter(description = "Id de la plante", example = "1") @PathVariable Long id) {
        return plantService.findById(id);
    }

    @PostMapping
    @Operation(summary = "Créer une plante")
    @ApiResponse(responseCode = "201", description = "Plante créée")
    @ApiResponse(responseCode = "400", description = "Données invalides",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Nom déjà utilisé",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public ResponseEntity<PlantResponse> create(@Valid @RequestBody PlantRequest request) {
        PlantResponse created = plantService.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(created.id()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Modifier une plante", description = "active=true permet aussi de réactiver une plante.")
    @ApiResponse(responseCode = "200", description = "Plante modifiée")
    @ApiResponse(responseCode = "400", description = "Données invalides",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Plante introuvable",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Nom déjà utilisé",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public PlantResponse update(@PathVariable Long id, @Valid @RequestBody PlantRequest request) {
        return plantService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Désactiver une plante (suppression logique)", description = "La plante passe à active=false.")
    @ApiResponse(responseCode = "204", description = "Plante désactivée")
    @ApiResponse(responseCode = "404", description = "Plante introuvable",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        plantService.deactivate(id);
        return ResponseEntity.noContent().build();
    }

    // ---------- symptômes associés à la plante ----------

    @PostMapping("/{id}/symptoms")
    @Operation(summary = "Associer un symptôme à une plante",
            description = "Une association retirée auparavant est réactivée.")
    @ApiResponse(responseCode = "201", description = "Symptôme associé")
    @ApiResponse(responseCode = "404", description = "Plante ou symptôme introuvable",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Symptôme déjà associé à cette plante",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public ResponseEntity<PlantSymptomResponse> addSymptom(@PathVariable Long id,
                                                           @Valid @RequestBody PlantSymptomRequest request) {
        PlantSymptomResponse created = plantSymptomService.addSymptom(id, request);
        URI location = ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/api/plants/{id}/symptoms").buildAndExpand(id).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @DeleteMapping("/{id}/symptoms")
    @Operation(summary = "Retirer un symptôme d'une plante (suppression logique)",
            description = "L'association passe à active=false : le symptôme disparaît du questionnaire.")
    @ApiResponse(responseCode = "204", description = "Symptôme retiré")
    @ApiResponse(responseCode = "404", description = "Plante introuvable ou symptôme non associé",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public ResponseEntity<Void> removeSymptom(@PathVariable Long id,
                                              @Parameter(description = "Id du symptôme à retirer", example = "1")
                                              @RequestParam Long symptomId) {
        plantSymptomService.removeSymptom(id, symptomId);
        return ResponseEntity.noContent().build();
    }
}
