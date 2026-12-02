package tn.esprit.gestion_sante_des_cultures_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.esprit.gestion_sante_des_cultures_service.entity.Treatment;
import tn.esprit.gestion_sante_des_cultures_service.entity.enums.TreatmentType;

import java.util.List;

@Repository
public interface TreatmentRepository extends JpaRepository<Treatment, Long> {

    List<Treatment> findAllByOrderByNameAsc();

    List<Treatment> findByTreatmentTypeOrderByNameAsc(TreatmentType treatmentType);

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);
}
