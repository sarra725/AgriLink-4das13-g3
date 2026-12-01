package tn.esprit.gestion_sante_des_cultures_service.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.ConflictException;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.ResourceNotFoundException;
import tn.esprit.gestion_sante_des_cultures_service.dto.PlantRequest;
import tn.esprit.gestion_sante_des_cultures_service.dto.PlantResponse;
import tn.esprit.gestion_sante_des_cultures_service.entity.Plant;
import tn.esprit.gestion_sante_des_cultures_service.mapper.CropHealthMapper;
import tn.esprit.gestion_sante_des_cultures_service.repository.PlantRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class PlantService {

    private final PlantRepository plantRepository;

    /** Liste les plantes, éventuellement filtrées sur active. */
    @Transactional(readOnly = true)
    public List<PlantResponse> search(Boolean active) {
        List<Plant> plants = (active == null)
                ? plantRepository.findAllByOrderByNameAsc()
                : plantRepository.findByActiveOrderByNameAsc(active);
        return plants.stream().map(CropHealthMapper::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public PlantResponse findById(Long id) {
        return CropHealthMapper.toResponse(getPlant(id));
    }

    public PlantResponse create(PlantRequest request) {
        if (plantRepository.existsByNameIgnoreCase(request.name().trim())) {
            throw new ConflictException("Une plante nommée '" + request.name().trim() + "' existe déjà");
        }
        Plant plant = new Plant();
        CropHealthMapper.updateEntity(plant, request);
        return CropHealthMapper.toResponse(plantRepository.save(plant));
    }

    public PlantResponse update(Long id, PlantRequest request) {
        Plant plant = getPlant(id);
        if (plantRepository.existsByNameIgnoreCaseAndIdNot(request.name().trim(), id)) {
            throw new ConflictException("Une autre plante s'appelle déjà '" + request.name().trim() + "'");
        }
        CropHealthMapper.updateEntity(plant, request);
        return CropHealthMapper.toResponse(plantRepository.save(plant));
    }

    /** Suppression logique : la plante passe à active=false et n'est plus proposée aux agriculteurs. */
    public void deactivate(Long id) {
        Plant plant = getPlant(id);
        plant.setActive(false);
        plantRepository.save(plant);
    }

    // ---------- utilisé par les autres services ----------

    public Plant getPlant(Long id) {
        return plantRepository.findById(id).orElseThrow(() -> ResourceNotFoundException.of("Plante", id));
    }

    /** Côté agriculteur : une plante désactivée est considérée comme introuvable. */
    public Plant getActivePlant(Long id) {
        Plant plant = getPlant(id);
        if (!Boolean.TRUE.equals(plant.getActive())) {
            throw ResourceNotFoundException.of("Plante", id);
        }
        return plant;
    }
}
