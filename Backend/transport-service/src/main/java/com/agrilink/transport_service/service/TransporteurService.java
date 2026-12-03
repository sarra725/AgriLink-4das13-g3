package com.agrilink.transport_service.service;

import com.agrilink.transport_service.dto.TransporteurRequest;
import com.agrilink.transport_service.enums.StatutValidation;
import com.agrilink.transport_service.exception.ConflictException;
import com.agrilink.transport_service.exception.ResourceNotFoundException;
import com.agrilink.transport_service.model.Transporteur;
import com.agrilink.transport_service.repository.TransporteurRepository;
import com.agrilink.transport_service.repository.VehiculeRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class TransporteurService {

    private final TransporteurRepository repository;
    private final VehiculeRepository vehicules;

    // CREER : un nouveau profil est toujours EN_ATTENTE de validation
    public Transporteur creer(TransporteurRequest req) {

        if (repository.existsByIdUtilisateur(req.idUtilisateur())) {
            throw new ConflictException(
                    "Un profil transporteur existe déjà pour l'utilisateur " + req.idUtilisateur()
            );
        }

        return repository.save(Transporteur.builder()
                .idUtilisateur(req.idUtilisateur())
                .nom(req.nom())
                .prenom(req.prenom())
                .email(req.email())
                .telephone(req.telephone())
                .nomEntreprise(req.nomEntreprise())
                .zonesCouverture(req.zonesCouverture() != null
                        ? req.zonesCouverture()
                        : List.of())
                .disponible(req.disponible() != null
                        ? req.disponible()
                        : true)
                .statutValidation(StatutValidation.EN_ATTENTE)
                .build());
    }

    public List<Transporteur> lister() {
        return repository.findAll();
    }

    public Transporteur trouver(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Transporteur introuvable : " + id
                ));
    }

    // MODIFIER : la validation n'est jamais changée ici
    public Transporteur modifier(String id, TransporteurRequest req) {

        Transporteur t = trouver(id);

        if (!t.getIdUtilisateur().equals(req.idUtilisateur())
                && repository.existsByIdUtilisateur(req.idUtilisateur())) {

            throw new ConflictException(
                    "Un profil transporteur existe déjà pour l'utilisateur " + req.idUtilisateur()
            );
        }

        t.setIdUtilisateur(req.idUtilisateur());
        t.setTelephone(req.telephone());
        t.setNomEntreprise(req.nomEntreprise());

        // Champs facultatifs : s'ils sont absents, on garde la valeur actuelle
        if (req.nom() != null) {
            t.setNom(req.nom());
        }

        if (req.prenom() != null) {
            t.setPrenom(req.prenom());
        }

        if (req.email() != null) {
            t.setEmail(req.email());
        }

        if (req.zonesCouverture() != null) {
            t.setZonesCouverture(req.zonesCouverture());
        }

        if (req.disponible() != null) {
            t.setDisponible(req.disponible());
        }

        return repository.save(t);
    }

    // VALIDER / REFUSER
    public Transporteur changerValidation(String id, StatutValidation statut) {

        Transporteur t = trouver(id);

        t.setStatutValidation(statut);

        return repository.save(t);
    }

    // SUPPRIMER : refusé tant que le transporteur possède des véhicules
    public void supprimer(String id) {

        trouver(id);

        if (!vehicules.findByTransporteurId(id).isEmpty()) {
            throw new ConflictException(
                    "Impossible de supprimer ce transporteur : il possède encore des véhicules. Supprimez-les d'abord."
            );
        }

        repository.deleteById(id);
    }
}