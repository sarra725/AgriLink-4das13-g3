package tn.esprit.gestion_sante_des_cultures_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.esprit.gestion_sante_des_cultures_service.entity.DiagnosisAnswer;

@Repository
public interface DiagnosisAnswerRepository extends JpaRepository<DiagnosisAnswer, Long> {
}
