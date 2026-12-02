package tn.esprit.gestion_sante_des_cultures_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import tn.esprit.gestion_sante_des_cultures_service.entity.DiseaseRule;

import java.util.List;

@Repository
public interface DiseaseRuleRepository extends JpaRepository<DiseaseRule, Long> {

    List<DiseaseRule> findByDiseaseIdOrderByPriorityAscIdAsc(Long diseaseId);

    /**
     * Règles utilisables par le moteur de diagnostic :
     * règle active, maladie active, et conditions portant sur la plante du diagnostic.
     * (Une règle n'a pas de plantId : sa plante est déduite de ses conditions.)
     */
    @Query("""
            select distinct r from DiseaseRule r
            join r.conditions c
            where c.plantSymptom.plant.id = :plantId
              and r.active = true
              and r.disease.active = true
            order by r.priority asc, r.id asc
            """)
    List<DiseaseRule> findActiveByPlant(@Param("plantId") Long plantId);
}
