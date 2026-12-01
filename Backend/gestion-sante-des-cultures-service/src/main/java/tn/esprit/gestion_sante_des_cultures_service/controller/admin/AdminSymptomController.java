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
import tn.esprit.gestion_sante_des_cultures_service.dto.SymptomRequest;
import tn.esprit.gestion_sante_des_cultures_service.dto.SymptomResponse;
import tn.esprit.gestion_sante_des_cultures_service.service.SymptomService;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/admin/symptoms")
@RequiredArgsConstructor
@Tag(name = "Admin - Symptômes", description = "Gestion des symptômes")
public class AdminSymptomController {

    private final SymptomService symptomService;

    @GetMapping
    @Operation(summary = "Lister les symptômes", description = "Filtre optionnel sur active.")
    public List<SymptomResponse> findAll(@RequestParam(required = false) Boolean active) {
        return symptomService.search(active);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consulter un symptôme")
    @ApiResponse(responseCode = "404", description = "Symptôme introuvable",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public SymptomResponse findById(@PathVariable Long id) {
        return symptomService.findById(id);
    }

    @PostMapping
    @Operation(summary = "Créer un symptôme")
    @ApiResponse(responseCode = "201", description = "Symptôme créé")
    @ApiResponse(responseCode = "400", description = "Données invalides",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Nom déjà utilisé",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public ResponseEntity<SymptomResponse> create(@Valid @RequestBody SymptomRequest request) {
        SymptomResponse created = symptomService.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(created.id()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Modifier un symptôme")
    @ApiResponse(responseCode = "404", description = "Symptôme introuvable",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Nom déjà utilisé",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public SymptomResponse update(@PathVariable Long id, @Valid @RequestBody SymptomRequest request) {
        return symptomService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Désactiver un symptôme (suppression logique)")
    @ApiResponse(responseCode = "204", description = "Symptôme désactivé")
    @ApiResponse(responseCode = "404", description = "Symptôme introuvable",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        symptomService.deactivate(id);
        return ResponseEntity.noContent().build();
    }
}
