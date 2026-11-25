package com.agrilink.transport_service.service;

import com.agrilink.transport_service.dto.VehiculeRequest;
import com.agrilink.transport_service.enums.StatutVehicule;
import com.agrilink.transport_service.model.Vehicule;
import com.agrilink.transport_service.repository.TransporteurRepository;
import com.agrilink.transport_service.repository.VehiculeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class VehiculeService {

    private final VehiculeRepository repository;
    private final TransporteurRepository transporteurRepository;

    public Vehicule creer(VehiculeRequest req) {
        verifierTransporteur(req.transporteurId());
        if (repository.existsByNumeroImmatriculation(req.numeroImmatriculation())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Numéro d'immatriculation déjà utilisé : " + req.numeroImmatriculation());
        }
        if (req.statut() == StatutVehicule.AFFECTE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Un véhicule ne peut pas être créé avec le statut AFFECTE");
        }
        return repository.save(Vehicule.builder()
                .transporteurId(req.transporteurId())
                .numeroImmatriculation(req.numeroImmatriculation())
                .capaciteKg(req.capaciteKg())
                .statut(req.statut() != null ? req.statut() : StatutVehicule.DISPONIBLE)
                .build());
    }

    public List<Vehicule> lister(String transporteurId, StatutVehicule statut) {
        if (transporteurId != null) {
            return repository.findByTransporteurId(transporteurId).stream()
                    .filter(v -> statut == null || v.getStatut() == statut)
                    .toList();
        }
        return statut != null ? repository.findByStatut(statut) : repository.findAll();
    }

    public Vehicule trouver(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Véhicule introuvable : " + id));
    }

    public Vehicule modifier(String id, VehiculeRequest req) {
        Vehicule v = trouver(id);
        verifierTransporteur(req.transporteurId());
        if (!v.getNumeroImmatriculation().equals(req.numeroImmatriculation())
                && repository.existsByNumeroImmatriculation(req.numeroImmatriculation())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Numéro d'immatriculation déjà utilisé : " + req.numeroImmatriculation());
        }
        // Le statut AFFECTE est géré uniquement par le système (affectation d'une livraison)
        if (req.statut() == StatutVehicule.AFFECTE && v.getStatut() != StatutVehicule.AFFECTE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Le statut AFFECTE est attribué automatiquement lors d'une affectation");
        }
        if (v.getStatut() == StatutVehicule.AFFECTE && req.statut() != null && req.statut() != StatutVehicule.AFFECTE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Le statut d'un véhicule affecté à une livraison ne peut pas être modifié manuellement");
        }
        v.setTransporteurId(req.transporteurId());
        v.setNumeroImmatriculation(req.numeroImmatriculation());
        v.setCapaciteKg(req.capaciteKg());
        if (req.statut() != null) {
            v.setStatut(req.statut());
        }
        return repository.save(v);
    }

    public void supprimer(String id) {
        Vehicule v = trouver(id);
        if (v.getStatut() == StatutVehicule.AFFECTE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Impossible de supprimer un véhicule affecté à une livraison en cours");
        }
        repository.deleteById(id);
    }

    private void verifierTransporteur(String transporteurId) {
        if (!transporteurRepository.existsById(transporteurId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Transporteur introuvable : " + transporteurId);
        }
    }
}