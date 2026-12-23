package tn.esprit.gestion_sante_des_cultures_service.controller.farmer;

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
import tn.esprit.gestion_sante_des_cultures_service.client.CultureClient;
import tn.esprit.gestion_sante_des_cultures_service.client.FermeClient;
import tn.esprit.gestion_sante_des_cultures_service.dto.CreateDiagnosisRequest;
import tn.esprit.gestion_sante_des_cultures_service.dto.DiagnosisAnswerRequest;
import tn.esprit.gestion_sante_des_cultures_service.dto.DiagnosisResponse;
import tn.esprit.gestion_sante_des_cultures_service.messaging.MaladieDetecteePublisher;
import tn.esprit.gestion_sante_des_cultures_service.service.DiagnosisService;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/diagnoses")
@RequiredArgsConstructor
@Tag(name = "Agriculteur - Diagnostics", description = "Créer un diagnostic, cocher les symptômes, l'exécuter")
public class DiagnosisController {

    private final DiagnosisService diagnosisService;
    private final FermeClient fermeClient;
    private final CultureClient cultureClient;
    private final MaladieDetecteePublisher maladieDetecteePublisher;

    @PostMapping
    @Operation(summary = "Démarrer un diagnostic",
            description = "Crée un diagnostic IN_PROGRESS pour une plante active. cultureId est facultatif : "
                    + "s'il est donné, la culture doit être dans la ferme farmId (vérifié chez exploitation-service).")
    @ApiResponse(responseCode = "201", description = "Diagnostic créé")
    @ApiResponse(responseCode = "400", description = "Données invalides",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "403", description = "Ferme d'un autre agriculteur, ou culture d'une autre ferme",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Plante introuvable ou désactivée, ferme ou culture introuvable",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Culture déjà récoltée",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public ResponseEntity<DiagnosisResponse> start(@Valid @RequestBody CreateDiagnosisRequest request) {
        fermeClient.verifierFerme(request.farmId(), request.userId());                    // appel à exploitation-service
        if (request.cultureId() != null) {                                                // culture facultative
            cultureClient.verifierCulture(request.cultureId(), request.farmId());
        }
        DiagnosisResponse created = diagnosisService.start(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(created.id()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PostMapping("/{id}/answers")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cocher un symptôme observé")
    @ApiResponse(responseCode = "201", description = "Symptôme ajouté, diagnostic renvoyé")
    @ApiResponse(responseCode = "400", description = "Symptôme hors du questionnaire de la plante",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Diagnostic introuvable",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Symptôme déjà coché ou diagnostic terminé",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public DiagnosisResponse addAnswer(@PathVariable Long id, @Valid @RequestBody DiagnosisAnswerRequest request) {
        return diagnosisService.addAnswer(id, request);
    }

    @DeleteMapping("/{id}/answers/{symptomId}")
    @Operation(summary = "Décocher un symptôme")
    @ApiResponse(responseCode = "200", description = "Symptôme retiré, diagnostic renvoyé")
    @ApiResponse(responseCode = "404", description = "Diagnostic introuvable ou symptôme non coché",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Diagnostic terminé",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public DiagnosisResponse removeAnswer(@PathVariable Long id, @PathVariable Long symptomId) {
        return diagnosisService.removeAnswer(id, symptomId);
    }

    @PostMapping("/{id}/run")
    @Operation(summary = "Exécuter le diagnostic",
            description = "Évalue les règles actives de la plante, enregistre les maladies retenues (pourcentage, "
                    + "explication, recommandation, traitements actifs) et passe le diagnostic à COMPLETED. "
                    + "Si une maladie est trouvée et que le diagnostic a une culture, l'événement MaladieDetectee "
                    + "est envoyé dans RabbitMQ (exchange agrilink.events, clé maladie.detectee).")
    @ApiResponse(responseCode = "200", description = "Diagnostic exécuté")
    @ApiResponse(responseCode = "400", description = "Aucun symptôme coché",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Diagnostic introuvable",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Diagnostic déjà exécuté",
            content = @Content(schema = @Schema(implementation = ProblemDetail.class)))
    public DiagnosisResponse run(@PathVariable Long id) {
        DiagnosisResponse resultat = diagnosisService.run(id);
        maladieDetecteePublisher.publier(resultat);   // RabbitMQ : prévient exploitation-service (asynchrone)
        return resultat;
    }

    @GetMapping("/history")
    @Operation(summary = "Historique des diagnostics d'un agriculteur", description = "Du plus récent au plus ancien.")
    public List<DiagnosisResponse> history(@Parameter(description = "Id de l'agriculteur", example = "1")
                                           @RequestParam Long userId) {
        return diagnosisService.history(userId);
    }
}
