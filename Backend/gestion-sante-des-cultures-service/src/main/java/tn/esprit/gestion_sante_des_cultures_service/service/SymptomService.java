package tn.esprit.gestion_sante_des_cultures_service.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.ConflictException;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.ResourceNotFoundException;
import tn.esprit.gestion_sante_des_cultures_service.dto.SymptomRequest;
import tn.esprit.gestion_sante_des_cultures_service.dto.SymptomResponse;
import tn.esprit.gestion_sante_des_cultures_service.entity.Symptom;
import tn.esprit.gestion_sante_des_cultures_service.mapper.CropHealthMapper;
import tn.esprit.gestion_sante_des_cultures_service.repository.SymptomRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class SymptomService {

    private final SymptomRepository symptomRepository;

    @Transactional(readOnly = true)
    public List<SymptomResponse> search(Boolean active) {
        List<Symptom> symptoms = (active == null)
                ? symptomRepository.findAllByOrderByNameAsc()
                : symptomRepository.findByActiveOrderByNameAsc(active);
        return symptoms.stream().map(CropHealthMapper::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public SymptomResponse findById(Long id) {
        return CropHealthMapper.toResponse(getSymptom(id));
    }

    public SymptomResponse create(SymptomRequest request) {
        if (symptomRepository.existsByNameIgnoreCase(request.name().trim())) {
            throw new ConflictException("Un symptôme nommé '" + request.name().trim() + "' existe déjà");
        }
        Symptom symptom = new Symptom();
        CropHealthMapper.updateEntity(symptom, request);
        return CropHealthMapper.toResponse(symptomRepository.save(symptom));
    }

    public SymptomResponse update(Long id, SymptomRequest request) {
        Symptom symptom = getSymptom(id);
        if (symptomRepository.existsByNameIgnoreCaseAndIdNot(request.name().trim(), id)) {
            throw new ConflictException("Un autre symptôme s'appelle déjà '" + request.name().trim() + "'");
        }
        CropHealthMapper.updateEntity(symptom, request);
        return CropHealthMapper.toResponse(symptomRepository.save(symptom));
    }

    /** Suppression logique : le symptôme disparaît de tous les questionnaires. */
    public void deactivate(Long id) {
        Symptom symptom = getSymptom(id);
        symptom.setActive(false);
        symptomRepository.save(symptom);
    }

    public Symptom getSymptom(Long id) {
        return symptomRepository.findById(id).orElseThrow(() -> ResourceNotFoundException.of("Symptôme", id));
    }
}
