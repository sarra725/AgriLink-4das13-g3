package tn.esprit.gestion_sante_des_cultures_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.esprit.gestion_sante_des_cultures_service.entity.Diagnosis;

import java.util.List;

@Repository
public interface DiagnosisRepository extends JpaRepository<Diagnosis, Long> {

    /** Historique d'un agriculteur, du plus récent au plus ancien. */
    List<Diagnosis> findByUserIdOrderByCreatedAtDescIdDesc(Long userId);
}
