package com.agrilink.transport_service.service;

import com.agrilink.transport_service.enums.ModeAffectation;
import com.agrilink.transport_service.enums.StatutLivraison;
import com.agrilink.transport_service.enums.StatutVehicule;
import com.agrilink.transport_service.enums.TypeEvenement;

import com.agrilink.transport_service.exception.ConflictException;
import com.agrilink.transport_service.exception.ResourceNotFoundException;

import com.agrilink.transport_service.model.AffectationLivraison;
import com.agrilink.transport_service.model.EvenementSuivi;
import com.agrilink.transport_service.model.Livraison;
import com.agrilink.transport_service.model.Transporteur;
import com.agrilink.transport_service.model.Vehicule;

import com.agrilink.transport_service.repository.AffectationRepository;
import com.agrilink.transport_service.repository.LivraisonRepository;
import com.agrilink.transport_service.repository.TransporteurRepository;
import com.agrilink.transport_service.repository.VehiculeRepository;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class AffectationService {

    private final AffectationRepository affectations;
    private final VehiculeRepository vehicules;
    private final LivraisonRepository livraisons;
    private final TransporteurRepository transporteurs;
    private final MongoTemplate mongo;

    public AffectationService(
            AffectationRepository affectations,
            VehiculeRepository vehicules,
            LivraisonRepository livraisons,
            TransporteurRepository transporteurs,
            MongoTemplate mongo) {

        this.affectations = affectations;
        this.vehicules = vehicules;
        this.livraisons = livraisons;
        this.transporteurs = transporteurs;
        this.mongo = mongo;
    }

    public AffectationLivraison affecterAutomatiquement(String idLivraison) {

        Livraison livraison = livraisonAAffecter(idLivraison);

        List<Vehicule> candidats =
                vehicules.findByCapaciteKgGreaterThanEqualAndStatutNotOrderByCapaciteKgAsc(
                        livraison.getQuantiteKg(),
                        StatutVehicule.EN_MAINTENANCE
                );

        int refusesParTransporteur = 0;

        for (Vehicule vehicule : candidats) {

            if (!vehicule.isAvailableOn(
                    livraison.getDatePrevue(),
                    datesOccupees(vehicule.getId()))) {
                continue;
            }

            // Le transporteur doit être validé, disponible et couvrir la destination
            if (!transporteurAutorise(vehicule, livraison, true)) {
                refusesParTransporteur++;
                continue;
            }

            try {
                return enregistrer(
                        livraison,
                        vehicule,
                        ModeAffectation.AUTOMATIQUE
                );
            } catch (DuplicateKeyException e) {
                if (affectations
                        .findByIdLivraisonAndActifTrue(idLivraison)
                        .isPresent()) {
                    throw new ConflictException(
                            "Cette livraison est déjà affectée"
                    );
                }
            }
        }

        if (refusesParTransporteur > 0) {
            throw new ConflictException(
                    "Aucun véhicule utilisable : "
                            + refusesParTransporteur
                            + " véhicule(s) libre(s) appartiennent à un transporteur non validé, "
                            + "indisponible ou qui ne couvre pas la destination"
            );
        }

        throw new ConflictException(
                "Aucun véhicule disponible avec une capacité suffisante"
        );
    }

    public AffectationLivraison affecterManuellement(
            String idLivraison,
            String idVehicule) {

        Livraison livraison = livraisonAAffecter(idLivraison);

        Vehicule vehicule = vehicules.findById(idVehicule)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Véhicule introuvable : " + idVehicule
                        ));

        if (!vehicule.canCarry(livraison.getQuantiteKg())) {
            throw new ConflictException(
                    "Capacité du véhicule insuffisante"
            );
        }

        if (!vehicule.isAvailableOn(
                livraison.getDatePrevue(),
                datesOccupees(idVehicule))) {

            throw new ConflictException(
                    "Véhicule indisponible à la date prévue"
            );
        }

        if (!transporteurAutorise(vehicule, livraison, false)) {
            throw new ConflictException(
                    "Le transporteur de ce véhicule n'est pas validé ou n'est pas disponible"
            );
        }

        return enregistrer(
                livraison,
                vehicule,
                ModeAffectation.MANUELLE
        );
    }

    public void liberer(String idLivraison) {

        affectations
                .findByIdLivraisonAndActifTrue(idLivraison)
                .ifPresent(a -> {

                    a.setActif(false);
                    affectations.save(a);

                    actualiserStatutVehicule(a.getIdVehicule());
                });
    }

    public List<AffectationLivraison> lister(
            String idLivraison,
            String idVehicule) {

        if (idLivraison != null) {
            return affectations.findByIdLivraison(idLivraison)
                    .stream()
                    .filter(a -> idVehicule == null
                            || idVehicule.equals(a.getIdVehicule()))
                    .toList();
        }

        if (idVehicule != null) {
            return affectations.findByIdVehicule(idVehicule);
        }

        return affectations.findAll();
    }

    public AffectationLivraison trouver(String id) {

        return affectations.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Affectation introuvable : " + id
                        ));
    }

    private AffectationLivraison enregistrer(
            Livraison livraison,
            Vehicule vehicule,
            ModeAffectation mode) {

        AffectationLivraison affectation =
                new AffectationLivraison();

        affectation.setIdLivraison(livraison.getId());
        affectation.setIdVehicule(vehicule.getId());
        affectation.setDatePrevue(livraison.getDatePrevue());
        affectation.setDateAffectation(LocalDateTime.now());
        affectation.setModeAffectation(mode);
        affectation.setActif(true);

        AffectationLivraison enregistree =
                affectations.insert(affectation);

        try {
            livraison.changerStatut(StatutLivraison.AFFECTEE);
            tracerAffectation(livraison, vehicule, mode);
            livraisons.save(livraison);

        } catch (RuntimeException e) {

            affectations.delete(enregistree);
            throw e;
        }

        actualiserStatutVehicule(vehicule.getId());

        return enregistree;
    }

    // Historique : « Affectation » (le détail est dans l'affectation elle-même)
    private void tracerAffectation(
            Livraison livraison,
            Vehicule vehicule,
            ModeAffectation mode) {

        if (livraison.getEvenements() == null) {
            livraison.setEvenements(new ArrayList<>());
        }

        EvenementSuivi e = new EvenementSuivi();

        e.setId(UUID.randomUUID().toString());
        e.setType(TypeEvenement.AFFECTATION);
        e.setNouveauStatut(livraison.getStatut());
        e.setCommentaire(
                "Vehicle " + vehicule.getNumeroImmatriculation()
                        + " assigned (" + (mode == ModeAffectation.AUTOMATIQUE ? "automatic" : "manual") + ")"
        );
        e.setDateHeureEvenement(LocalDateTime.now());

        livraison.getEvenements().add(e);
    }

    // Règle métier : transporteur VALIDE et disponible ; en automatique, il doit aussi couvrir la destination
    private boolean transporteurAutorise(
            Vehicule vehicule,
            Livraison livraison,
            boolean verifierZones) {

        Transporteur t = transporteurs
                .findById(vehicule.getTransporteurId())
                .orElse(null);

        if (t == null || !t.peutRecevoirDesLivraisons()) {
            return false;
        }

        if (!verifierZones
                || t.getZonesCouverture() == null
                || t.getZonesCouverture().isEmpty()) {
            return true; // aucune zone renseignée = couvre tout le pays
        }

        String destination = normaliser(
                livraison.getItineraire() == null
                        ? null
                        : livraison.getItineraire().getDestination()
        );

        return t.getZonesCouverture()
                .stream()
                .map(this::normaliser)
                .anyMatch(zone -> !zone.isBlank() && destination.contains(zone));
    }

    private String normaliser(String s) {
        if (s == null) {
            return "";
        }
        return Normalizer.normalize(s, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .trim();
    }

    // Identifiants des livraisons confiées à un transporteur (via ses véhicules)
    public List<String> idsLivraisonsDuTransporteur(String idTransporteur) {

        List<String> idsVehicules = vehicules
                .findByTransporteurId(idTransporteur)
                .stream()
                .map(Vehicule::getId)
                .toList();

        if (idsVehicules.isEmpty()) {
            return List.of();
        }

        List<AffectationLivraison> siennes = mongo.find(
                Query.query(Criteria.where("idVehicule").in(idsVehicules)),
                AffectationLivraison.class
        );

        Set<String> ids = new LinkedHashSet<>();

        for (AffectationLivraison a : siennes) {

            if (a.isActif()) {
                ids.add(a.getIdLivraison());
                continue;
            }

            // Affectation terminée : on ne garde que la dernière affectation de la livraison
            AffectationLivraison derniere = affectations
                    .findByIdLivraison(a.getIdLivraison())
                    .stream()
                    .max(Comparator.comparing(
                            AffectationLivraison::getDateAffectation,
                            Comparator.nullsFirst(Comparator.<LocalDateTime>naturalOrder())))
                    .orElse(null);

            if (derniere != null && a.getId().equals(derniere.getId())) {
                ids.add(a.getIdLivraison());
            }
        }

        return new ArrayList<>(ids);
    }

    private Livraison livraisonAAffecter(String id) {

        Livraison livraison = livraisons.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Livraison introuvable : " + id
                        ));

        if (livraison.getStatut() != StatutLivraison.CREEE) {

            throw new ConflictException(
                    "Seule une livraison CREEE peut être affectée"
            );
        }

        if (affectations
                .findByIdLivraisonAndActifTrue(id)
                .isPresent()) {

            throw new ConflictException(
                    "Cette livraison est déjà affectée"
            );
        }

        return livraison;
    }

    private List<LocalDate> datesOccupees(String idVehicule) {

        return affectations
                .findByIdVehiculeAndActifTrue(idVehicule)
                .stream()
                .map(AffectationLivraison::getDatePrevue)
                .toList();
    }

    private void actualiserStatutVehicule(String idVehicule) {

        boolean occupe =
                !affectations
                        .findByIdVehiculeAndActifTrue(idVehicule)
                        .isEmpty();

        StatutVehicule statut = occupe
                ? StatutVehicule.AFFECTE
                : StatutVehicule.DISPONIBLE;

        Query query = Query.query(
                Criteria.where("_id").is(idVehicule)
                        .and("statut").ne(
                                StatutVehicule.EN_MAINTENANCE
                        )
        );

        Update update = new Update()
                .set("statut", statut);

        mongo.updateFirst(query, update, Vehicule.class);
    }
}