package com.agrilink.transport_service.service;

import com.agrilink.transport_service.dto.VehiculeRequest;
import com.agrilink.transport_service.enums.StatutVehicule;
import com.agrilink.transport_service.exception.BadRequestException;
import com.agrilink.transport_service.exception.ConflictException;
import com.agrilink.transport_service.exception.ResourceNotFoundException;
import com.agrilink.transport_service.model.AffectationLivraison;
import com.agrilink.transport_service.model.Transporteur;
import com.agrilink.transport_service.model.Vehicule;
import com.agrilink.transport_service.repository.AffectationRepository;
import com.agrilink.transport_service.repository.TransporteurRepository;
import com.agrilink.transport_service.repository.VehiculeRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class VehiculeService {

    private final VehiculeRepository repository;
    private final TransporteurRepository transporteurRepository;
    private final AffectationRepository affectations;

    // Créer un véhicule
    public Vehicule creer(VehiculeRequest req) {

        verifierTransporteur(req.transporteurId());

        if (repository.existsByNumeroImmatriculation(
                req.numeroImmatriculation())) {

            throw new ConflictException(
                    "Numéro d'immatriculation déjà utilisé : "
                            + req.numeroImmatriculation()
            );
        }

        if (req.statut() == StatutVehicule.AFFECTE) {

            throw new BadRequestException(
                    "Un véhicule ne peut pas être créé avec le statut AFFECTE"
            );
        }

        return repository.save(Vehicule.builder()
                .transporteurId(req.transporteurId())
                .numeroImmatriculation(req.numeroImmatriculation())
                .capaciteKg(req.capaciteKg())
                .statut(req.statut() != null
                        ? req.statut()
                        : StatutVehicule.DISPONIBLE)
                .build());
    }

    // Lister les véhicules avec filtres optionnels
    public List<Vehicule> lister(
            String transporteurId,
            StatutVehicule statut) {

        if (transporteurId != null && !transporteurId.isBlank()) {

            return repository.findByTransporteurId(transporteurId)
                    .stream()
                    .filter(v -> statut == null || v.getStatut() == statut)
                    .toList();
        }

        return statut != null
                ? repository.findByStatut(statut)
                : repository.findAll();
    }

    // Trouver un véhicule par son ID MongoDB
    public Vehicule trouver(String id) {

        return repository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Véhicule introuvable : " + id
                        ));
    }

    // Modifier un véhicule
    public Vehicule modifier(String id, VehiculeRequest req) {

        Vehicule v = trouver(id);

        verifierTransporteur(req.transporteurId());

        if (!v.getNumeroImmatriculation().equals(
                req.numeroImmatriculation())
                && repository.existsByNumeroImmatriculation(
                req.numeroImmatriculation())) {

            throw new ConflictException(
                    "Numéro d'immatriculation déjà utilisé : "
                            + req.numeroImmatriculation()
            );
        }

        if (req.statut() == StatutVehicule.AFFECTE
                && v.getStatut() != StatutVehicule.AFFECTE) {

            throw new BadRequestException(
                    "Le statut AFFECTE est attribué automatiquement lors d'une affectation"
            );
        }

        if (v.getStatut() == StatutVehicule.AFFECTE
                && req.statut() != null
                && req.statut() != StatutVehicule.AFFECTE) {

            throw new ConflictException(
                    "Le statut d'un véhicule affecté à une livraison ne peut pas être modifié manuellement"
            );
        }

        v.setTransporteurId(req.transporteurId());
        v.setNumeroImmatriculation(req.numeroImmatriculation());
        v.setCapaciteKg(req.capaciteKg());

        if (req.statut() != null) {
            v.setStatut(req.statut());
        }

        return repository.save(v);
    }

    // Supprimer un véhicule
    public void supprimer(String id) {

        Vehicule v = trouver(id);

        if (v.getStatut() == StatutVehicule.AFFECTE) {

            throw new ConflictException(
                    "Impossible de supprimer un véhicule affecté à une livraison en cours"
            );
        }

        repository.deleteById(id);
    }

    // Véhicules réellement utilisables à une date donnée :
    // pas en maintenance, pas déjà pris ce jour-là, capacité suffisante,
    // et transporteur validé + disponible.
    public List<Vehicule> disponibles(LocalDate date, Double quantiteKg) {

        if (date == null) {
            throw new BadRequestException("La date est obligatoire");
        }

        return repository.findAll()
                .stream()
                .filter(v -> quantiteKg == null || v.canCarry(quantiteKg))
                .filter(v -> v.isAvailableOn(date, datesOccupees(v.getId())))
                .filter(this::transporteurApte)
                .toList();
    }

    private List<LocalDate> datesOccupees(String idVehicule) {
        return affectations.findByIdVehiculeAndActifTrue(idVehicule)
                .stream()
                .map(AffectationLivraison::getDatePrevue)
                .toList();
    }

    private boolean transporteurApte(Vehicule v) {
        return transporteurRepository.findById(v.getTransporteurId())
                .map(Transporteur::peutRecevoirDesLivraisons)
                .orElse(false);
    }

    // Vérifier l'existence du transporteur
    private void verifierTransporteur(String transporteurId) {

        if (!transporteurRepository.existsById(transporteurId)) {

            throw new ResourceNotFoundException(
                    "Transporteur introuvable : " + transporteurId
            );
        }
    }
}
