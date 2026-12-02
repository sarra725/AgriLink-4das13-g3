package tn.esprit.gestion_sante_des_cultures_service.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.BusinessRuleException;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.ConflictException;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.ResourceNotFoundException;
import tn.esprit.gestion_sante_des_cultures_service.dto.DiseaseRuleRequest;
import tn.esprit.gestion_sante_des_cultures_service.dto.DiseaseRuleResponse;
import tn.esprit.gestion_sante_des_cultures_service.dto.RuleConditionRequest;
import tn.esprit.gestion_sante_des_cultures_service.entity.Disease;
import tn.esprit.gestion_sante_des_cultures_service.entity.DiseaseRule;
import tn.esprit.gestion_sante_des_cultures_service.entity.DiseaseRuleCondition;
import tn.esprit.gestion_sante_des_cultures_service.entity.PlantSymptom;
import tn.esprit.gestion_sante_des_cultures_service.mapper.CropHealthMapper;
import tn.esprit.gestion_sante_des_cultures_service.repository.DiseaseRuleConditionRepository;
import tn.esprit.gestion_sante_des_cultures_service.repository.DiseaseRuleRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class DiseaseRuleService {

    private final DiseaseRuleRepository diseaseRuleRepository;
    private final DiseaseRuleConditionRepository conditionRepository;
    private final DiseaseService diseaseService;
    private final PlantSymptomService plantSymptomService;

    // ---------- CRUD des règles d'une maladie : /api/admin/diseases/{id}/rules ----------

    @Transactional(readOnly = true)
    public List<DiseaseRuleResponse> findByDisease(Long diseaseId) {
        diseaseService.getDisease(diseaseId);
        return diseaseRuleRepository.findByDiseaseIdOrderByPriorityAscIdAsc(diseaseId).stream()
                .map(CropHealthMapper::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public DiseaseRuleResponse findById(Long diseaseId, Long ruleId) {
        return CropHealthMapper.toResponse(getRuleOfDisease(diseaseId, ruleId));
    }

    public DiseaseRuleResponse create(Long diseaseId, DiseaseRuleRequest request) {
        Disease disease = diseaseService.getDisease(diseaseId);
        DiseaseRule rule = DiseaseRule.builder().build(); // le builder initialise la liste des conditions
        CropHealthMapper.updateEntity(rule, request);
        rule.setDisease(disease);
        return CropHealthMapper.toResponse(diseaseRuleRepository.save(rule));
    }

    public DiseaseRuleResponse update(Long diseaseId, Long ruleId, DiseaseRuleRequest request) {
        DiseaseRule rule = getRuleOfDisease(diseaseId, ruleId);
        CropHealthMapper.updateEntity(rule, request);
        return CropHealthMapper.toResponse(diseaseRuleRepository.save(rule));
    }

    /** Supprime la règle et ses conditions (aucun résultat de diagnostic ne référence une règle). */
    public void delete(Long diseaseId, Long ruleId) {
        diseaseRuleRepository.delete(getRuleOfDisease(diseaseId, ruleId));
    }

    // ---------- conditions : /api/admin/rules/{id}/conditions ----------

    /**
     * Ajoute une condition (symptôme d'une plante + poids) à une règle.
     * - le symptôme de plante existe (404) ;
     * - pas deux fois le même symptôme dans la règle (409) ;
     * - toutes les conditions d'une règle appartiennent à la MÊME plante (400).
     */
    public DiseaseRuleResponse addCondition(Long ruleId, RuleConditionRequest request) {
        DiseaseRule rule = getRule(ruleId);
        PlantSymptom plantSymptom = plantSymptomService.getPlantSymptom(request.plantSymptomId());

        if (conditionRepository.existsByDiseaseRuleIdAndPlantSymptomId(ruleId, plantSymptom.getId())) {
            throw new ConflictException("Ce symptôme de plante est déjà une condition de la règle " + ruleId);
        }
        if (!rule.getConditions().isEmpty()) {
            Long rulePlantId = rule.getConditions().get(0).getPlantSymptom().getPlant().getId();
            if (!rulePlantId.equals(plantSymptom.getPlant().getId())) {
                throw new BusinessRuleException("Toutes les conditions d'une règle doivent concerner la même plante : "
                        + "cette règle porte sur la plante " + rulePlantId + ", pas sur la plante "
                        + plantSymptom.getPlant().getId());
            }
        }

        DiseaseRuleCondition condition = new DiseaseRuleCondition();
        condition.setDiseaseRule(rule);
        condition.setPlantSymptom(plantSymptom);
        condition.setWeight(request.weight());
        rule.getConditions().add(conditionRepository.save(condition));
        return CropHealthMapper.toResponse(rule);
    }

    /** Retire la condition qui porte sur ce symptôme de plante. */
    public DiseaseRuleResponse removeCondition(Long ruleId, Long plantSymptomId) {
        DiseaseRule rule = getRule(ruleId);
        DiseaseRuleCondition condition = rule.getConditions().stream()
                .filter(c -> c.getPlantSymptom().getId().equals(plantSymptomId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException(
                        "La règle " + ruleId + " n'a pas de condition sur le symptôme de plante " + plantSymptomId));
        rule.getConditions().remove(condition); // orphanRemoval : la condition est supprimée en base
        return CropHealthMapper.toResponse(rule);
    }

    // ---------- outils ----------

    public DiseaseRule getRule(Long ruleId) {
        return diseaseRuleRepository.findById(ruleId)
                .orElseThrow(() -> ResourceNotFoundException.of("Règle de diagnostic", ruleId));
    }

    /** La règle doit appartenir à la maladie de l'URL, sinon elle est introuvable pour cette maladie. */
    private DiseaseRule getRuleOfDisease(Long diseaseId, Long ruleId) {
        diseaseService.getDisease(diseaseId);
        DiseaseRule rule = getRule(ruleId);
        if (!rule.getDisease().getId().equals(diseaseId)) {
            throw new ResourceNotFoundException("La règle " + ruleId + " n'appartient pas à la maladie " + diseaseId);
        }
        return rule;
    }
}
