package com.agrilink.transport_service.service;

import com.agrilink.transport_service.client.CommandeGateway;
import com.agrilink.transport_service.client.LotGateway;
import com.agrilink.transport_service.dto.IncidentRequest;
import com.agrilink.transport_service.dto.LivraisonRequest;
import com.agrilink.transport_service.dto.LivraisonUpdateRequest;
import com.agrilink.transport_service.enums.StatutLivraison;
import com.agrilink.transport_service.enums.TypeEvenement;
import com.agrilink.transport_service.exception.BadRequestException;
import com.agrilink.transport_service.exception.ConflictException;
import com.agrilink.transport_service.exception.ResourceNotFoundException;
import com.agrilink.transport_service.messaging.EventPublisher;
import com.agrilink.transport_service.model.AffectationLivraison;
import com.agrilink.transport_service.model.EvenementSuivi;
import com.agrilink.transport_service.model.Itineraire;
import com.agrilink.transport_service.model.Livraison;
import com.agrilink.transport_service.repository.LivraisonRepository;

import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class LivraisonService {

    private static final int TENTATIVES_MAX = 5;

    private final LivraisonRepository livraisons;
    private final AffectationService affectations;
    private final EstimationService estimation;
    private final LotGateway lots;
    private final EventPublisher evenements;
    private final MongoTemplate mongo;
    private final CommandeGateway commandes;
    private final SecureRandom aleatoire = new SecureRandom();

    public LivraisonService(
            LivraisonRepository livraisons,
            AffectationService affectations,
            EstimationService estimation,
            LotGateway lots,
            EventPublisher evenements,
            MongoTemplate mongo,
            CommandeGateway commandes) {

        this.livraisons = livraisons;
        this.affectations = affectations;
        this.estimation = estimation;
        this.lots = lots;
        this.evenements = evenements;
        this.mongo = mongo;
        this.commandes = commandes;
    }

    // CREATION D'UNE LIVRAISON
    public Livraison creer(LivraisonRequest r) {

        if (livraisons.existsByIdCommande(r.idCommande())) {
            throw new ConflictException(
                    "Une livraison existe déjà pour la commande "
                            + r.idCommande()
            );
        }

        String origine = lots.trouverLot(r.idLot()).adresseEntrepot();

        Livraison l = new Livraison();

        l.setIdCommande(r.idCommande());
        l.setIdLot(r.idLot());
        l.setIdClient(r.idClient());
        l.setIdVendeur(r.idVendeur());
        l.setQuantiteKg(r.quantiteKg());
        l.setDatePrevue(r.datePrevue());

        Double distance = estimation.distanceKm(
                r.distanceKm(),
                r.origineLatitude(),
                r.origineLongitude(),
                r.destinationLatitude(),
                r.destinationLongitude(),
                origine,
                r.destination()
        );

        if (distance == null) {
            throw new BadRequestException(
                    "Distance non calculable"
            );
        }

        return initialiser(l, origine, r.destination(), distance);
    }

    // INITIALISATION
    public Livraison initialiser(
            Livraison l,
            String origine,
            String destination,
            Double distance) {

        Itineraire itineraire = new Itineraire();

        itineraire.setOrigine(origine);

        l.setItineraire(itineraire);

        appliquerEstimation(l, destination, distance);

        l.setCodeConfirmation(
                String.format("%06d", aleatoire.nextInt(1_000_000))
        );

        l.setStatut(StatutLivraison.CREEE);

        tracer(l, TypeEvenement.CREATION, "Livraison créée");

        return livraisons.save(l);
    }

    // LISTE DES LIVRAISONS
    public List<Livraison> lister(
            StatutLivraison statut,
            LocalDate date,
            Long idClient,
            Long idVendeur,
            String idTransporteur) {

        Query query = new Query()
                .with(Sort.by("datePrevue", "_id"));

        if (statut != null) {
            query.addCriteria(
                    Criteria.where("statut").is(statut)
            );
        }

        if (date != null) {
            query.addCriteria(
                    Criteria.where("datePrevue").is(date)
            );
        }

        if (idClient != null) {
            query.addCriteria(
                    Criteria.where("idClient").is(idClient)
            );
        }

        // Livraisons des produits d'un agriculteur (vendeur)
        if (idVendeur != null) {
            query.addCriteria(
                    Criteria.where("idVendeur").is(idVendeur)
            );
        }

        // Livraisons confiées à un transporteur (via les affectations de ses véhicules)
        if (idTransporteur != null && !idTransporteur.isBlank()) {

            query.addCriteria(
                    Criteria.where("_id").in(
                            affectations.idsLivraisonsDuTransporteur(idTransporteur)
                    )
            );

            // Sans filtre de statut explicite, on masque les livraisons encore non affectées
            if (statut == null) {
                query.addCriteria(
                        Criteria.where("statut").ne(StatutLivraison.CREEE)
                );
            }
        }

        return mongo.find(query, Livraison.class);
    }

    // RECHERCHER UNE LIVRAISON
    public Livraison trouver(String id) {
        return charger(id);
    }

    // MODIFIER UNE LIVRAISON
    public Livraison modifier(
            String id,
            LivraisonUpdateRequest r) {

        Livraison l = charger(id);

        if (l.getStatut() != StatutLivraison.CREEE) {
            throw new ConflictException(
                    "Seule une livraison CREEE peut être modifiée"
            );
        }

        l.setQuantiteKg(r.quantiteKg());
        l.setDatePrevue(r.datePrevue());

        Itineraire it = l.getItineraire();

        boolean memeDestination =
                r.destination().equals(it.getDestination());

        Double distance = r.distanceKm() == null && memeDestination
                ? it.getDistanceKm()
                : estimation.distanceKm(
                r.distanceKm(),
                null,
                null,
                null,
                null,
                it.getOrigine(),
                r.destination()
        );

        if (distance == null) {
            throw new BadRequestException(
                    "Distance non calculable : fournissez distanceKm"
            );
        }

        appliquerEstimation(l, r.destination(), distance);

        return livraisons.save(l);
    }

    // SUPPRIMER UNE LIVRAISON
    public void supprimer(String id) {

        Livraison l = charger(id);

        if (l.getStatut() != StatutLivraison.CREEE
                && l.getStatut() != StatutLivraison.ANNULEE) {

            throw new ConflictException(
                    "Seule une livraison CREEE ou ANNULEE peut être supprimée"
            );
        }

        affectations.liberer(id);

        livraisons.delete(l);
    }

    // CHANGER LE STATUT
    public Livraison changerStatut(
            String id,
            StatutLivraison nouveau,
            String commentaire) {

        Livraison l = charger(id);

        if (nouveau == StatutLivraison.ANNULEE) {
            return annuler(l, commentaire);
        }

        switch (nouveau) {

            case EN_COURS -> {

                l.changerStatut(nouveau);

                tracer(l, TypeEvenement.CHANGEMENT_STATUT,
                        commentaire == null || commentaire.isBlank()
                                ? "Transport démarré"
                                : commentaire);

                Livraison sauvee = livraisons.save(l);

                evenements.livraisonDemarree(sauvee);

                return sauvee;
            }

            case ECHOUEE -> {
                return echouer(
                        l,
                        commentaire == null
                                ? "Échec de livraison"
                                : commentaire
                );
            }

            case LIVREE -> throw new ConflictException(
                    "Utilisez /confirmation avec le code"
            );

            default -> throw new ConflictException(
                    "Les statuts CREEE et AFFECTEE sont gérés par les affectations"
            );
        }
    }

    // CONFIRMATION DE RECEPTION
    public Livraison confirmerReception(
            String id,
            String code) {

        Livraison l = charger(id);

        if (l.getTentativesConfirmation() >= TENTATIVES_MAX) {
            throw new ConflictException(
                    "Trop de codes erronés"
            );
        }

        // Incrémenter le nombre de tentatives
        l.setTentativesConfirmation(
                l.getTentativesConfirmation() + 1
        );

        // Sauvegarder les tentatives avant la vérification
        livraisons.save(l);

        // La méthode du modèle retourne void
        // Elle lance BadRequestException si le code est incorrect
        l.confirmerReception(code);

        tracer(l, TypeEvenement.CONFIRMATION, "Réception confirmée avec le code");

        Livraison sauvee = livraisons.save(l);

        affectations.liberer(id);

        evenements.livraisonTerminee(sauvee);

        return sauvee;
    }

    // SIGNALER UN INCIDENT
    public Livraison signalerIncident(
            String id,
            IncidentRequest r) {

        Livraison l = charger(id);

        if (r.type() == TypeEvenement.ECHEC_LIVRAISON) {
            return echouer(l, r.commentaire());
        }

        if (r.type() != TypeEvenement.RETARD
                && r.type() != TypeEvenement.PRODUIT_ENDOMMAGE) {

            throw new BadRequestException(
                    "Type d'incident invalide"
            );
        }

        if (l.getStatut() != StatutLivraison.AFFECTEE
                && l.getStatut() != StatutLivraison.EN_COURS) {

            throw new ConflictException(
                    "Incident possible seulement sur une livraison AFFECTEE ou EN_COURS"
            );
        }

        // Enregistre l'incident (RETARD ou PRODUIT_ENDOMMAGE) dans l'historique
        tracer(l, r.type(), r.commentaire());

        return livraisons.save(l);
    }

    // RETIRER UNE AFFECTATION
    public void retirerAffectation(String idAffectation) {

        AffectationLivraison a =
                affectations.trouver(idAffectation);

        if (!a.isActif()) {
            throw new ConflictException(
                    "Affectation déjà inactive"
            );
        }

        String idLivraison = a.getIdLivraison();

        Livraison l = charger(idLivraison);

        l.changerStatut(StatutLivraison.CREEE);

        tracer(l, TypeEvenement.LIBERATION, "Affectation retirée : véhicule libéré");

        livraisons.save(l);

        affectations.liberer(idLivraison);
    }

    // REINITIALISER LES TENTATIVES
    public void reinitialiserTentatives(String id) {

        Livraison l = charger(id);

        l.setTentativesConfirmation(0);

        livraisons.save(l);
    }

    // CONSULTER LE CODE DE CONFIRMATION
    public String codeConfirmation(String id) {

        Livraison l = charger(id);

        return l.getCodeConfirmation();
    }

    // ANNULATION D'UNE COMMANDE
    public boolean annulerCommande(
            Long idCommande,
            String motif) {

        Livraison l = livraisons.findByIdCommande(idCommande)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Aucune livraison pour la commande "
                                        + idCommande
                        )
                );

        if (l.getStatut() == StatutLivraison.ANNULEE) {
            affectations.liberer(l.getId());
            return true;
        }

        if (!l.getStatut().peutPasserA(
                StatutLivraison.ANNULEE)) {
            return false;
        }

        annuler(l, motif);

        return true;
    }

    // ANNULER
    private Livraison annuler(
            Livraison l,
            String motif) {

        l.changerStatut(StatutLivraison.ANNULEE);

        tracer(l, TypeEvenement.CHANGEMENT_STATUT,
                motif == null || motif.isBlank() ? "Livraison annulée" : motif);

        Livraison sauvee = livraisons.save(l);

        affectations.liberer(l.getId());

        return sauvee;
    }

    // ECHEC DE LIVRAISON
    private Livraison echouer(
            Livraison l,
            String motif) {

        l.changerStatut(StatutLivraison.ECHOUEE);

        tracer(l, TypeEvenement.ECHEC_LIVRAISON, motif);

        Livraison sauvee = livraisons.save(l);

        affectations.liberer(l.getId());

        evenements.livraisonEchouee(sauvee, motif);

        return sauvee;
    }

    // CALCULER LE COUT ET LA DISTANCE
    private void appliquerEstimation(
            Livraison l,
            String destination,
            Double distance) {

        Itineraire it = l.getItineraire();

        it.setDestination(destination);
        it.setDistanceKm(distance);

        it.setDureeEstimeeMinutes(
                estimation.dureeMinutes(distance)
        );

        l.setCoutEstime(prixTotal(l.getIdCommande()));
    }

    // PRIX TOTAL = montant réel de la commande + 7 DT de livraison
    private BigDecimal prixTotal(Long idCommande) {
        try {
            BigDecimal montant = commandes.trouverCommande(idCommande).montantTotal();
            return montant == null ? null : montant.add(new BigDecimal("7"));
        } catch (RuntimeException e) {
            return null; // commande introuvable ou Marché arrêté
        }
    }

    // ENREGISTRER UN EVENEMENT DANS L'HISTORIQUE (il est sauvegardé avec la livraison)
    private void tracer(
            Livraison l,
            TypeEvenement type,
            String commentaire) {

        if (l.getEvenements() == null) {
            l.setEvenements(new ArrayList<>());
        }

        EvenementSuivi e = new EvenementSuivi();

        e.setId(UUID.randomUUID().toString());
        e.setType(type);
        e.setNouveauStatut(l.getStatut());
        e.setCommentaire(commentaire);
        e.setDateHeureEvenement(LocalDateTime.now());

        l.getEvenements().add(e);
    }

    // CHARGER UNE LIVRAISON
    private Livraison charger(String id) {

        return livraisons.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Livraison introuvable : " + id
                        )
                );
    }
}