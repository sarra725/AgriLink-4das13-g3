package tn.esprit.gestion_sante_des_cultures_service.mapper;

import tn.esprit.gestion_sante_des_cultures_service.dto.*;
import tn.esprit.gestion_sante_des_cultures_service.entity.*;

import java.util.Comparator;
import java.util.List;

/**
 * Conversion entre entités et DTO. Les entités JPA ne sortent jamais du service,
 * ce qui évite aussi les récursions JSON des relations bidirectionnelles.
 */
public final class CropHealthMapper {

    private CropHealthMapper() {
    }

    private static String trim(String value) {
        return value == null ? null : value.trim();
    }

    private static boolean activeOrTrue(Boolean active) {
        return active == null || active;
    }

    // ---------- Plant ----------

    public static void updateEntity(Plant plant, PlantRequest request) {
        plant.setName(request.name().trim());
        plant.setScientificName(trim(request.scientificName()));
        plant.setDescription(request.description());
        plant.setFamily(trim(request.family()));
        plant.setVariety(trim(request.variety()));
        plant.setImageUrl(trim(request.imageUrl()));
        plant.setActive(activeOrTrue(request.active()));
    }

    public static PlantResponse toResponse(Plant plant) {
        return new PlantResponse(plant.getId(), plant.getName(), plant.getScientificName(), plant.getDescription(),
                plant.getFamily(), plant.getVariety(), plant.getImageUrl(), plant.getActive(),
                plant.getCreatedAt(), plant.getUpdatedAt());
    }

    // ---------- Symptom ----------

    public static void updateEntity(Symptom symptom, SymptomRequest request) {
        symptom.setName(request.name().trim());
        symptom.setDescription(request.description());
        symptom.setImageUrl(trim(request.imageUrl()));
        symptom.setActive(activeOrTrue(request.active()));
    }

    public static SymptomResponse toResponse(Symptom symptom) {
        return new SymptomResponse(symptom.getId(), symptom.getName(), symptom.getDescription(),
                symptom.getImageUrl(), symptom.getActive(), symptom.getCreatedAt(), symptom.getUpdatedAt());
    }

    // ---------- PlantSymptom ----------

    /** Copie l'ordre et l'aide. La plante, le symptôme et l'état sont fixés par le service. */
    public static void updateEntity(PlantSymptom plantSymptom, PlantSymptomRequest request) {
        plantSymptom.setDisplayOrder(request.displayOrder());
        plantSymptom.setHelpText(request.helpText());
    }

    public static PlantSymptomResponse toResponse(PlantSymptom ps) {
        return new PlantSymptomResponse(ps.getId(), ps.getPlant().getId(), ps.getPlant().getName(),
                ps.getSymptom().getId(), ps.getSymptom().getName(), ps.getSymptom().getDescription(),
                ps.getDisplayOrder(), ps.getHelpText(), ps.getActive());
    }

    // ---------- Treatment ----------

    public static void updateEntity(Treatment treatment, TreatmentRequest request) {
        treatment.setName(request.name().trim());
        treatment.setDescription(request.description());
        treatment.setTreatmentType(request.treatmentType());
        treatment.setInstructions(request.instructions());
        treatment.setDosage(trim(request.dosage()));
        treatment.setFrequency(trim(request.frequency()));
        treatment.setDuration(trim(request.duration()));
        treatment.setPrecautions(request.precautions());
        treatment.setActive(activeOrTrue(request.active()));
    }

    public static TreatmentResponse toResponse(Treatment t) {
        return new TreatmentResponse(t.getId(), t.getName(), t.getDescription(), t.getTreatmentType(),
                t.getInstructions(), t.getDosage(), t.getFrequency(), t.getDuration(), t.getPrecautions(),
                t.getActive());
    }

    // ---------- Disease ----------

    /** Copie les champs simples. Les traitements sont fixés par le service. */
    public static void updateEntity(Disease disease, DiseaseRequest request) {
        disease.setName(request.name().trim());
        disease.setScientificName(trim(request.scientificName()));
        disease.setDescription(request.description());
        disease.setSymptomsDescription(request.symptomsDescription());
        disease.setCauses(request.causes());
        disease.setPrevention(request.prevention());
        disease.setImageUrl(trim(request.imageUrl()));
        disease.setActive(activeOrTrue(request.active()));
    }

    /** Côté admin : tous les traitements associés, actifs ou non. Le nombre de règles est calculé, pas stocké. */
    public static DiseaseResponse toResponse(Disease d) {
        List<TreatmentResponse> treatments = d.getTreatments().stream()
                .sorted(Comparator.comparing(Treatment::getName, String.CASE_INSENSITIVE_ORDER))
                .map(CropHealthMapper::toResponse)
                .toList();
        return new DiseaseResponse(d.getId(), d.getName(), d.getScientificName(), d.getDescription(),
                d.getSymptomsDescription(), d.getCauses(), d.getPrevention(), d.getImageUrl(), d.getActive(),
                treatments, d.getRules().size());
    }

    /** Côté agriculteur : seulement les traitements actifs. */
    public static List<TreatmentResponse> activeTreatments(Disease disease) {
        return disease.getTreatments().stream()
                .filter(t -> Boolean.TRUE.equals(t.getActive()))
                .sorted(Comparator.comparing(Treatment::getName, String.CASE_INSENSITIVE_ORDER))
                .map(CropHealthMapper::toResponse)
                .toList();
    }

    // ---------- DiseaseRule ----------

    /** Copie les champs simples. La maladie et les conditions sont fixées par le service. */
    public static void updateEntity(DiseaseRule rule, DiseaseRuleRequest request) {
        rule.setName(request.name().trim());
        rule.setDescription(request.description());
        rule.setMatchType(request.matchType());
        rule.setPriority(request.priority());
        rule.setMinMatchPercentage(request.minMatchPercentage());
        rule.setActive(activeOrTrue(request.active()));
    }

    public static RuleConditionResponse toResponse(DiseaseRuleCondition c) {
        return new RuleConditionResponse(c.getId(), c.getPlantSymptom().getId(),
                c.getPlantSymptom().getSymptom().getId(), c.getPlantSymptom().getSymptom().getName(), c.getWeight());
    }

    /** La plante d'une règle n'est pas stockée : elle est déduite de ses conditions. */
    public static DiseaseRuleResponse toResponse(DiseaseRule rule) {
        Plant plant = rule.getConditions().isEmpty() ? null
                : rule.getConditions().get(0).getPlantSymptom().getPlant();
        List<RuleConditionResponse> conditions = rule.getConditions().stream()
                .map(CropHealthMapper::toResponse)
                .toList();
        return new DiseaseRuleResponse(rule.getId(), rule.getDisease().getId(), rule.getDisease().getName(),
                plant == null ? null : plant.getId(), plant == null ? null : plant.getName(),
                rule.getName(), rule.getDescription(), rule.getMatchType(), rule.getPriority(),
                rule.getMinMatchPercentage(), rule.getActive(), conditions);
    }

    // ---------- Diagnosis ----------

    public static DiagnosisResultResponse toResponse(DiagnosisResult r) {
        return new DiagnosisResultResponse(r.getId(), r.getDisease().getId(), r.getDisease().getName(),
                r.getMatchPercentage(), r.getMatchedCount(), r.getTotalCount(), r.getExplanation(),
                r.getRecommendation(), r.getConfirmed(), activeTreatments(r.getDisease()));
    }

    /**
     * plantName est passé par le service, car Diagnosis ne garde que l'id de la plante (pas de relation JPA).
     * Les résultats gardent l'ordre de l'entité (@OrderBy : pourcentage décroissant, puis ordre d'insertion,
     * c'est-à-dire la priorité de la règle).
     */
    public static DiagnosisResponse toResponse(Diagnosis d, String plantName) {
        List<Long> symptomIds = d.getAnswers().stream().map(DiagnosisAnswer::getSymptomId).toList();
        List<DiagnosisResultResponse> results = d.getResults().stream()
                .map(CropHealthMapper::toResponse)
                .toList();
        return new DiagnosisResponse(d.getId(), d.getUserId(), d.getFarmId(), d.getCultureId(), d.getPlantId(), plantName,
                d.getStatus(), d.getDiagnosedAt(), d.getNotes(), d.getCreatedAt(), symptomIds, results);
    }
}
