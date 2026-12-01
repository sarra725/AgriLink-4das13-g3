package tn.esprit.gestion_sante_des_cultures_service.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.ConflictException;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.ResourceNotFoundException;
import tn.esprit.gestion_sante_des_cultures_service.dto.PlantSymptomRequest;
import tn.esprit.gestion_sante_des_cultures_service.dto.PlantSymptomResponse;
import tn.esprit.gestion_sante_des_cultures_service.entity.Plant;
import tn.esprit.gestion_sante_des_cultures_service.entity.PlantSymptom;
import tn.esprit.gestion_sante_des_cultures_service.entity.Symptom;
import tn.esprit.gestion_sante_des_cultures_service.mapper.CropHealthMapper;
import tn.esprit.gestion_sante_des_cultures_service.repository.PlantSymptomRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class PlantSymptomService {

    private final PlantSymptomRepository plantSymptomRepository;
    private final PlantService plantService;
    private final SymptomService symptomService;

    /** Agriculteur : le questionnaire d'une plante active (associations et symptômes actifs). */
    @Transactional(readOnly = true)
    public List<PlantSymptomResponse> questionnaire(Long plantId) {
        plantService.getActivePlant(plantId);
        return plantSymptomRepository.findByPlantIdAndActiveTrueAndSymptomActiveTrueOrderByDisplayOrderAscIdAsc(plantId)
                .stream().map(CropHealthMapper::toResponse).toList();
    }

    /**
     * Associe un symptôme à une plante.
     * Le couple (plante, symptôme) est unique : une association retirée (active=false) est réactivée,
     * une association déjà active donne 409.
     */
    public PlantSymptomResponse addSymptom(Long plantId, PlantSymptomRequest request) {
        Plant plant = plantService.getPlant(plantId);
        Symptom symptom = symptomService.getSymptom(request.symptomId());

        PlantSymptom plantSymptom = plantSymptomRepository.findByPlantIdAndSymptomId(plantId, symptom.getId())
                .orElse(null);
        if (plantSymptom != null && Boolean.TRUE.equals(plantSymptom.getActive())) {
            throw new ConflictException("Le symptôme '" + symptom.getName() + "' est déjà associé à la plante '"
                    + plant.getName() + "'");
        }
        if (plantSymptom == null) {
            plantSymptom = new PlantSymptom();
            plantSymptom.setPlant(plant);
            plantSymptom.setSymptom(symptom);
        }
        CropHealthMapper.updateEntity(plantSymptom, request);
        plantSymptom.setActive(true);
        return CropHealthMapper.toResponse(plantSymptomRepository.save(plantSymptom));
    }

    /**
     * Retire un symptôme d'une plante (suppression logique : active=false).
     * L'association est conservée car des conditions de règles peuvent y faire référence.
     */
    public void removeSymptom(Long plantId, Long symptomId) {
        plantService.getPlant(plantId);
        PlantSymptom plantSymptom = plantSymptomRepository.findByPlantIdAndSymptomId(plantId, symptomId)
                .filter(ps -> Boolean.TRUE.equals(ps.getActive()))
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Le symptôme " + symptomId + " n'est pas associé à la plante " + plantId));
        plantSymptom.setActive(false);
        plantSymptomRepository.save(plantSymptom);
    }

    public PlantSymptom getPlantSymptom(Long id) {
        return plantSymptomRepository.findById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Symptôme de plante", id));
    }
}
