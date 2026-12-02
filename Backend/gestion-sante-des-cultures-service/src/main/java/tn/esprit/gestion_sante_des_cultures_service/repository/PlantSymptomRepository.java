package tn.esprit.gestion_sante_des_cultures_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.esprit.gestion_sante_des_cultures_service.entity.PlantSymptom;

import java.util.List;
import java.util.Optional;

@Repository
public interface PlantSymptomRepository extends JpaRepository<PlantSymptom, Long> {

    /** Le questionnaire : associations actives d'une plante, dont le symptôme est actif, dans l'ordre d'affichage. */
    List<PlantSymptom> findByPlantIdAndActiveTrueAndSymptomActiveTrueOrderByDisplayOrderAscIdAsc(Long plantId);

    /** Le couple (plante, symptôme) est unique : au plus une association. */
    Optional<PlantSymptom> findByPlantIdAndSymptomId(Long plantId, Long symptomId);
}
