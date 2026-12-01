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
import tn.esprit.gestion_sante_des_cultures_service.dto.TreatmentRequest;
import tn.esprit.gestion_sante_des_cultures_service.dto.TreatmentResponse;
import tn.esprit.gestion_sante_des_cultures_service.entity.enums.TreatmentType;
import tn.esprit.gestion_sante_des_cultures_service.service.TreatmentService;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/admin/treatments")
@RequiredArgsConstructor
@Tag(name = "Admin - Traitements", description = "Gestion des traitements")
public class AdminTreatmentController {

    private final TreatmentService treatmentService;

    @GetMapping
    @Operation(summary = "Lister les traitements", description = "Filtre optionnel sur le type.")
    public List<TreatmentResponse> findAll(@RequestParam(required = false) TreatmentType type) {
        return treatmentService.search(type);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consulter un traitement")
    @ApiResponse(responseCode = "404", description = "Traitement introuvable",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public TreatmentResponse findById(@PathVariable Long id) {
        return treatmentService.findById(id);
    }

    @PostMapping
    @Operation(summary = "Créer un traitement")
    @ApiResponse(responseCode = "201", description = "Traitement créé")
    @ApiResponse(responseCode = "400", description = "Données invalides",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Nom déjà utilisé",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public ResponseEntity<TreatmentResponse> create(@Valid @RequestBody TreatmentRequest request) {
        TreatmentResponse created = treatmentService.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(created.id()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Modifier un traitement")
    @ApiResponse(responseCode = "404", description = "Traitement introuvable",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Nom déjà utilisé",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public TreatmentResponse update(@PathVariable Long id, @Valid @RequestBody TreatmentRequest request) {
        return treatmentService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Désactiver un traitement (suppression logique)",
            description = "Il n'est plus recommandé dans les diagnostics.")
    @ApiResponse(responseCode = "204", description = "Traitement désactivé")
    @ApiResponse(responseCode = "404", description = "Traitement introuvable",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        treatmentService.deactivate(id);
        return ResponseEntity.noContent().build();
    }
}
