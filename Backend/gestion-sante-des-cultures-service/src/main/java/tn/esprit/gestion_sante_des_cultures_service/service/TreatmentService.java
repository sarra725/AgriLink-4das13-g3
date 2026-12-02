package tn.esprit.gestion_sante_des_cultures_service.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.ConflictException;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.ResourceNotFoundException;
import tn.esprit.gestion_sante_des_cultures_service.dto.TreatmentRequest;
import tn.esprit.gestion_sante_des_cultures_service.dto.TreatmentResponse;
import tn.esprit.gestion_sante_des_cultures_service.entity.Treatment;
import tn.esprit.gestion_sante_des_cultures_service.entity.enums.TreatmentType;
import tn.esprit.gestion_sante_des_cultures_service.mapper.CropHealthMapper;
import tn.esprit.gestion_sante_des_cultures_service.repository.TreatmentRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class TreatmentService {

    private final TreatmentRepository treatmentRepository;

    @Transactional(readOnly = true)
    public List<TreatmentResponse> search(TreatmentType type) {
        List<Treatment> treatments = (type == null)
                ? treatmentRepository.findAllByOrderByNameAsc()
                : treatmentRepository.findByTreatmentTypeOrderByNameAsc(type);
        return treatments.stream().map(CropHealthMapper::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public TreatmentResponse findById(Long id) {
        return CropHealthMapper.toResponse(getTreatment(id));
    }

    public TreatmentResponse create(TreatmentRequest request) {
        if (treatmentRepository.existsByNameIgnoreCase(request.name().trim())) {
            throw new ConflictException("Un traitement nommé '" + request.name().trim() + "' existe déjà");
        }
        Treatment treatment = new Treatment();
        CropHealthMapper.updateEntity(treatment, request);
        return CropHealthMapper.toResponse(treatmentRepository.save(treatment));
    }

    public TreatmentResponse update(Long id, TreatmentRequest request) {
        Treatment treatment = getTreatment(id);
        if (treatmentRepository.existsByNameIgnoreCaseAndIdNot(request.name().trim(), id)) {
            throw new ConflictException("Un autre traitement s'appelle déjà '" + request.name().trim() + "'");
        }
        CropHealthMapper.updateEntity(treatment, request);
        return CropHealthMapper.toResponse(treatmentRepository.save(treatment));
    }

    /** Suppression logique : le traitement n'est plus recommandé dans les diagnostics. */
    public void deactivate(Long id) {
        Treatment treatment = getTreatment(id);
        treatment.setActive(false);
        treatmentRepository.save(treatment);
    }

    public Treatment getTreatment(Long id) {
        return treatmentRepository.findById(id).orElseThrow(() -> ResourceNotFoundException.of("Traitement", id));
    }
}
