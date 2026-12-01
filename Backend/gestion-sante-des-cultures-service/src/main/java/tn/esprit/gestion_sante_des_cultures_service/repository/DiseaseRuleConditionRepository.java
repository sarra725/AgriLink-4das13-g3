package tn.esprit.gestion_sante_des_cultures_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.esprit.gestion_sante_des_cultures_service.entity.DiseaseRuleCondition;

@Repository
public interface DiseaseRuleConditionRepository extends JpaRepository<DiseaseRuleCondition, Long> {

    /** Le couple (règle, symptôme de plante) est unique. */
    boolean existsByDiseaseRuleIdAndPlantSymptomId(Long diseaseRuleId, Long plantSymptomId);
}
