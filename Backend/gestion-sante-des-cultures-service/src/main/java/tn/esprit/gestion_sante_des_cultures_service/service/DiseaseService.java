package tn.esprit.gestion_sante_des_cultures_service.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.ConflictException;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.ResourceNotFoundException;
import tn.esprit.gestion_sante_des_cultures_service.dto.DiseaseRequest;
import tn.esprit.gestion_sante_des_cultures_service.dto.DiseaseResponse;
import tn.esprit.gestion_sante_des_cultures_service.entity.Disease;
import tn.esprit.gestion_sante_des_cultures_service.entity.Treatment;
import tn.esprit.gestion_sante_des_cultures_service.mapper.CropHealthMapper;
import tn.esprit.gestion_sante_des_cultures_service.repository.DiseaseRepository;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional
public class DiseaseService {

    private final DiseaseRepository diseaseRepository;
    private final TreatmentService treatmentService;

    @Transactional(readOnly = true)
    public List<DiseaseResponse> search(Boolean active) {
        List<Disease> diseases = (active == null)
                ? diseaseRepository.findAllByOrderByNameAsc()
                : diseaseRepository.findByActiveOrderByNameAsc(active);
        return diseases.stream().map(CropHealthMapper::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public DiseaseResponse findById(Long id) {
        return CropHealthMapper.toResponse(getDisease(id));
    }

    public DiseaseResponse create(DiseaseRequest request) {
        if (diseaseRepository.existsByNameIgnoreCase(request.name().trim())) {
            throw new ConflictException("Une maladie nommée '" + request.name().trim() + "' existe déjà");
        }
        Disease disease = Disease.builder().build(); // le builder initialise les collections
        CropHealthMapper.updateEntity(disease, request);
        disease.getTreatments().addAll(resolveTreatments(request.treatmentIds()));
        return CropHealthMapper.toResponse(diseaseRepository.save(disease));
    }

    public DiseaseResponse update(Long id, DiseaseRequest request) {
        Disease disease = getDisease(id);
        if (diseaseRepository.existsByNameIgnoreCaseAndIdNot(request.name().trim(), id)) {
            throw new ConflictException("Une autre maladie s'appelle déjà '" + request.name().trim() + "'");
        }
        CropHealthMapper.updateEntity(disease, request);
        if (request.treatmentIds() != null) { // null = on garde les traitements actuels
            disease.getTreatments().clear();
            disease.getTreatments().addAll(resolveTreatments(request.treatmentIds()));
        }
        return CropHealthMapper.toResponse(diseaseRepository.save(disease));
    }

    /** Suppression logique : la maladie et ses règles ne sont plus utilisées par le diagnostic. L'historique est conservé. */
    public void deactivate(Long id) {
        Disease disease = getDisease(id);
        disease.setActive(false);
        diseaseRepository.save(disease);
    }

    public Disease getDisease(Long id) {
        return diseaseRepository.findById(id).orElseThrow(() -> ResourceNotFoundException.of("Maladie", id));
    }

    private Set<Treatment> resolveTreatments(Set<Long> ids) {
        Set<Treatment> treatments = new LinkedHashSet<>();
        if (ids != null) {
            for (Long treatmentId : ids) {
                treatments.add(treatmentService.getTreatment(treatmentId)); // 404 si un id n'existe pas
            }
        }
        return treatments;
    }
}
