package tn.esprit.gestion_sante_des_cultures_service.controller.admin;

import io.swagger.v3.oas.annotations.Operation;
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
import tn.esprit.gestion_sante_des_cultures_service.dto.DiseaseRequest;
import tn.esprit.gestion_sante_des_cultures_service.dto.DiseaseResponse;
import tn.esprit.gestion_sante_des_cultures_service.service.DiseaseService;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/admin/diseases")
@RequiredArgsConstructor
@Tag(name = "Admin - Maladies", description = "Gestion des maladies et de leurs traitements recommandés")
public class AdminDiseaseController {

    private final DiseaseService diseaseService;

    @GetMapping
    @Operation(summary = "Lister les maladies", description = "Filtre optionnel sur active.")
    public List<DiseaseResponse> findAll(@RequestParam(required = false) Boolean active) {
        return diseaseService.search(active);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consulter une maladie")
    @ApiResponse(responseCode = "404", description = "Maladie introuvable",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public DiseaseResponse findById(@PathVariable Long id) {
        return diseaseService.findById(id);
    }

    @PostMapping
    @Operation(summary = "Créer une maladie", description = "treatmentIds : traitements recommandés (optionnel).")
    @ApiResponse(responseCode = "201", description = "Maladie créée")
    @ApiResponse(responseCode = "400", description = "Données invalides",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Un traitement est introuvable",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Nom déjà utilisé",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public ResponseEntity<DiseaseResponse> create(@Valid @RequestBody DiseaseRequest request) {
        DiseaseResponse created = diseaseService.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(created.id()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Modifier une maladie",
            description = "treatmentIds remplace la liste des traitements ; null = liste inchangée.")
    @ApiResponse(responseCode = "404", description = "Maladie ou traitement introuvable",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Nom déjà utilisé",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public DiseaseResponse update(@PathVariable Long id, @Valid @RequestBody DiseaseRequest request) {
        return diseaseService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Désactiver une maladie (suppression logique)",
            description = "Ses règles ne sont plus évaluées ; l'historique des diagnostics est conservé.")
    @ApiResponse(responseCode = "204", description = "Maladie désactivée")
    @ApiResponse(responseCode = "404", description = "Maladie introuvable",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        diseaseService.deactivate(id);
        return ResponseEntity.noContent().build();
    }
}
