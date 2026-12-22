package tn.esprit.gestion_sante_des_cultures_service.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.BusinessRuleException;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.ConflictException;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.ResourceNotFoundException;
import tn.esprit.gestion_sante_des_cultures_service.diagnostic.ConditionInput;
import tn.esprit.gestion_sante_des_cultures_service.diagnostic.DiagnosticEngine;
import tn.esprit.gestion_sante_des_cultures_service.diagnostic.ExplanationBuilder;
import tn.esprit.gestion_sante_des_cultures_service.diagnostic.RuleEvaluation;
import tn.esprit.gestion_sante_des_cultures_service.diagnostic.RuleInput;
import tn.esprit.gestion_sante_des_cultures_service.dto.CreateDiagnosisRequest;
import tn.esprit.gestion_sante_des_cultures_service.dto.DiagnosisAnswerRequest;
import tn.esprit.gestion_sante_des_cultures_service.dto.DiagnosisResponse;
import tn.esprit.gestion_sante_des_cultures_service.entity.*;
import tn.esprit.gestion_sante_des_cultures_service.entity.enums.DiagnosisStatus;
import tn.esprit.gestion_sante_des_cultures_service.mapper.CropHealthMapper;
import tn.esprit.gestion_sante_des_cultures_service.repository.DiagnosisAnswerRepository;
import tn.esprit.gestion_sante_des_cultures_service.repository.DiagnosisRepository;
import tn.esprit.gestion_sante_des_cultures_service.repository.DiagnosisResultRepository;
import tn.esprit.gestion_sante_des_cultures_service.repository.DiseaseRuleRepository;
import tn.esprit.gestion_sante_des_cultures_service.repository.PlantRepository;
import tn.esprit.gestion_sante_des_cultures_service.repository.PlantSymptomRepository;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Parcours de l'agriculteur :
 * 1. POST /api/diagnoses              -> diagnostic IN_PROGRESS pour une plante
 * 2. POST /api/diagnoses/{id}/answers -> coche un symptôme observé (autant de fois que nécessaire)
 *    DELETE .../answers/{symptomId}   -> décoche un symptôme
 * 3. POST /api/diagnoses/{id}/run     -> exécute le moteur, enregistre les résultats, statut COMPLETED
 */
@Service
@RequiredArgsConstructor
@Transactional
public class DiagnosisService {

    private final DiagnosisRepository diagnosisRepository;
    private final DiagnosisAnswerRepository diagnosisAnswerRepository;
    private final DiagnosisResultRepository diagnosisResultRepository;
    private final DiseaseRuleRepository diseaseRuleRepository;
    private final PlantSymptomRepository plantSymptomRepository;
    private final PlantRepository plantRepository;
    private final PlantService plantService;
    private final DiagnosticEngine diagnosticEngine;
    private final ExplanationBuilder explanationBuilder;

    // ---------- 1. démarrer ----------

    /** userId est envoyé par la page Angular dans la demande. */
    public DiagnosisResponse start(CreateDiagnosisRequest request) {
        Plant plant = plantService.getActivePlant(request.plantId());
        Diagnosis diagnosis = Diagnosis.builder() // le builder initialise les listes answers et results
                .userId(request.userId())
                .farmId(request.farmId())
                .cultureId(request.cultureId())
                .plantId(plant.getId())
                .notes(request.notes())
                .status(DiagnosisStatus.IN_PROGRESS)
                .build();
        return CropHealthMapper.toResponse(diagnosisRepository.save(diagnosis), plant.getName());
    }

    // ---------- 2. réponses ----------

    /** Ajoute un symptôme observé. Il doit faire partie du questionnaire actif de la plante du diagnostic. */
    public DiagnosisResponse addAnswer(Long diagnosisId, DiagnosisAnswerRequest request) {
        Diagnosis diagnosis = getInProgressDiagnosis(diagnosisId);
        Long symptomId = request.symptomId();

        if (!questionnaireSymptomIds(diagnosis.getPlantId()).contains(symptomId)) {
            throw new BusinessRuleException("Le symptôme " + symptomId
                    + " ne fait pas partie du questionnaire de la plante " + diagnosis.getPlantId());
        }
        boolean alreadyAnswered = diagnosis.getAnswers().stream().anyMatch(a -> a.getSymptomId().equals(symptomId));
        if (alreadyAnswered) {
            throw new ConflictException("Le symptôme " + symptomId + " est déjà coché pour ce diagnostic");
        }

        DiagnosisAnswer answer = new DiagnosisAnswer();
        answer.setSymptomId(symptomId);
        answer.setAnsweredAt(LocalDateTime.now());
        answer.setDiagnosis(diagnosis);
        // On enregistre l'enfant lui-même (persist) ; le diagnostic est déjà géré par JPA.
        diagnosis.getAnswers().add(diagnosisAnswerRepository.save(answer));
        return toResponse(diagnosis);
    }

    public DiagnosisResponse removeAnswer(Long diagnosisId, Long symptomId) {
        Diagnosis diagnosis = getInProgressDiagnosis(diagnosisId);
        DiagnosisAnswer answer = diagnosis.getAnswers().stream()
                .filter(a -> a.getSymptomId().equals(symptomId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Le symptôme " + symptomId + " n'est pas coché dans le diagnostic " + diagnosisId));
        diagnosis.getAnswers().remove(answer); // orphanRemoval : la réponse est supprimée en base
        return toResponse(diagnosis);
    }

    // ---------- 3. exécuter ----------

    /**
     * Exécute le diagnostic :
     * - réponses : symptôme coché = présent, autre symptôme du questionnaire = absent ;
     * - seulement les règles actives, de maladies actives, dont les conditions portent sur la plante du diagnostic ;
     * - pourcentage = poids des conditions correspondantes / poids total × 100 (calculé ici, jamais envoyé par le client) ;
     * - ALL / ANY + minMatchPercentage (DiagnosticEngine) ;
     * - une seule ligne par maladie : on garde le meilleur résultat ;
     * - tri par pourcentage décroissant, puis par priorité de règle (la plus petite valeur d'abord).
     */
    public DiagnosisResponse run(Long diagnosisId) {
        Diagnosis diagnosis = getInProgressDiagnosis(diagnosisId);
        if (diagnosis.getAnswers().isEmpty()) {
            throw new BusinessRuleException("Cochez au moins un symptôme avant de lancer le diagnostic");
        }

        Set<Long> observed = diagnosis.getAnswers().stream()
                .map(DiagnosisAnswer::getSymptomId)
                .collect(Collectors.toSet());
        Map<Long, Boolean> answers = new HashMap<>();
        questionnaireSymptomIds(diagnosis.getPlantId()).forEach(id -> answers.put(id, observed.contains(id)));

        List<DiseaseRule> rules = diseaseRuleRepository.findActiveByPlant(diagnosis.getPlantId());
        Map<Long, DiseaseRule> rulesById = rules.stream()
                .collect(Collectors.toMap(DiseaseRule::getId, r -> r));
        List<RuleInput> inputs = rules.stream().map(DiagnosisService::toRuleInput).toList();

        // Pourcentage décroissant, puis priorité croissante, puis id de règle (ordre stable).
        Comparator<RuleEvaluation> bestFirst = Comparator
                .comparingDouble(RuleEvaluation::confidence).reversed()
                .thenComparing(e -> rulesById.get(e.rule().ruleId()).getPriority())
                .thenComparing(e -> e.rule().ruleId());

        // Meilleur résultat de chaque maladie.
        Map<Long, RuleEvaluation> bestByDisease = new LinkedHashMap<>();
        diagnosticEngine.diagnose(inputs, answers).stream()
                .sorted(bestFirst)
                .forEach(e -> bestByDisease.putIfAbsent(e.rule().diseaseId(), e));

        LocalDateTime now = LocalDateTime.now();
        for (RuleEvaluation evaluation : bestByDisease.values()) { // déjà dans l'ordre bestFirst
            Disease disease = rulesById.get(evaluation.rule().ruleId()).getDisease();
            DiagnosisResult result = new DiagnosisResult();
            result.setDiagnosis(diagnosis);
            result.setDisease(disease);
            result.setMatchPercentage(evaluation.confidence());
            result.setMatchedCount(evaluation.satisfied().size());
            result.setTotalCount(evaluation.rule().conditions().size());
            result.setExplanation(explanationBuilder.build(evaluation));
            result.setRecommendation(buildRecommendation(disease));
            result.setConfirmed(false);
            diagnosis.getResults().add(diagnosisResultRepository.save(result));
        }

        diagnosis.setStatus(DiagnosisStatus.COMPLETED);
        diagnosis.setDiagnosedAt(now);
        return toResponse(diagnosis); // entité gérée : les changements sont enregistrés à la fin de la transaction
    }

    // ---------- historique ----------

    @Transactional(readOnly = true)
    public List<DiagnosisResponse> history(Long userId) {
        return diagnosisRepository.findByUserIdOrderByCreatedAtDescIdDesc(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    // ---------- outils ----------

    public Diagnosis getDiagnosis(Long id) {
        return diagnosisRepository.findById(id).orElseThrow(() -> ResourceNotFoundException.of("Diagnostic", id));
    }

    /** Les réponses ne se modifient plus et le diagnostic ne se relance pas une fois COMPLETED. */
    private Diagnosis getInProgressDiagnosis(Long id) {
        Diagnosis diagnosis = getDiagnosis(id);
        if (diagnosis.getStatus() != DiagnosisStatus.IN_PROGRESS) {
            throw new ConflictException("Le diagnostic " + id + " est déjà terminé (COMPLETED)");
        }
        return diagnosis;
    }

    /** Ids des symptômes du questionnaire actif de la plante. */
    private Set<Long> questionnaireSymptomIds(Long plantId) {
        return plantSymptomRepository
                .findByPlantIdAndActiveTrueAndSymptomActiveTrueOrderByDisplayOrderAscIdAsc(plantId).stream()
                .map(ps -> ps.getSymptom().getId())
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private DiagnosisResponse toResponse(Diagnosis diagnosis) {
        String plantName = plantRepository.findById(diagnosis.getPlantId()).map(Plant::getName).orElse(null);
        return CropHealthMapper.toResponse(diagnosis, plantName);
    }

    /** Convertit une règle JPA en RuleInput pour le moteur (qui ne dépend pas de JPA). */
    static RuleInput toRuleInput(DiseaseRule rule) {
        List<ConditionInput> conditions = rule.getConditions().stream()
                .map(c -> new ConditionInput(
                        c.getPlantSymptom().getSymptom().getId(),
                        c.getPlantSymptom().getSymptom().getName(),
                        true,           // une condition = le symptôme doit être observé
                        c.getWeight(),
                        false))         // le modèle n'a pas de condition obligatoire
                .toList();
        return new RuleInput(rule.getId(), rule.getDisease().getId(), rule.getDisease().getName(),
                rule.getMatchType(), rule.getMinMatchPercentage(), conditions);
    }

    /** Recommandation lisible : traitements actifs de la maladie + prévention. */
    static String buildRecommendation(Disease disease) {
        StringBuilder sb = new StringBuilder();
        String treatments = disease.getTreatments().stream()
                .filter(t -> Boolean.TRUE.equals(t.getActive()))
                .sorted(Comparator.comparing(Treatment::getName, String.CASE_INSENSITIVE_ORDER))
                .map(t -> t.getName() + " (" + t.getTreatmentType() + ")")
                .collect(Collectors.joining(", "));
        if (!treatments.isEmpty()) {
            sb.append("Traitements recommandés : ").append(treatments).append('.');
        }
        if (disease.getPrevention() != null && !disease.getPrevention().isBlank()) {
            if (!sb.isEmpty()) {
                sb.append('\n');
            }
            sb.append("Prévention : ").append(disease.getPrevention());
        }
        return sb.isEmpty() ? "Aucun traitement enregistré : consultez un technicien agricole." : sb.toString();
    }
}
