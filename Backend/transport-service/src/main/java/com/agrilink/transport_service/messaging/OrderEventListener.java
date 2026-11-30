package com.agrilink.transport_service.messaging;

import java.time.LocalDate;
import com.agrilink.transport_service.exception.ConflictException;
import com.agrilink.transport_service.client.LotGateway;
import com.agrilink.transport_service.config.RabbitConfig;
import com.agrilink.transport_service.enums.StatutLivraison;
import com.agrilink.transport_service.model.Livraison;
import com.agrilink.transport_service.repository.LivraisonRepository;
import com.agrilink.transport_service.service.AffectationService;
import com.agrilink.transport_service.service.EstimationService;
import com.agrilink.transport_service.service.LivraisonService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
public class OrderEventListener {

    private static final Logger log = LoggerFactory.getLogger(OrderEventListener.class);

    private final LivraisonService livraisonService;
    private final AffectationService affectationService;
    private final EstimationService estimation;
    private final LivraisonRepository livraisons;
    private final LotGateway lots;

    public OrderEventListener(LivraisonService livraisonService, AffectationService affectationService,
                              EstimationService estimation, LivraisonRepository livraisons, LotGateway lots) {
        this.livraisonService = livraisonService;
        this.affectationService = affectationService;
        this.estimation = estimation;
        this.livraisons = livraisons;
        this.lots = lots;
    }

    /** Idempotent : un message reçu deux fois ne crée qu'une livraison. */
    @RabbitListener(queues = RabbitConfig.QUEUE_ORDER_CONFIRMED)
    public void commandeConfirmee(OrderConfirmedEvent e) {
        if (e.idCommande() == null || e.idLot() == null || e.idClient() == null || e.quantiteKg() <= 0
                || e.adresseDestination() == null || e.adresseDestination().isBlank()) {
            throw new IllegalArgumentException("OrderConfirmed incomplet : " + e);
        }
        Livraison livraison = livraisons.findByIdCommande(e.idCommande()).orElseGet(() -> creer(e));
        if (livraison.getStatut() != StatutLivraison.CREEE) {
            return;
        }
        try {
            affectationService.affecterAutomatiquement(livraison.getId());
        } catch (ConflictException ex) {
            log.warn("Livraison {} non affectée : {}", livraison.getId(), ex.getMessage());
        }
    }

    @RabbitListener(queues = RabbitConfig.QUEUE_ORDER_CANCELLED)
    public void commandeAnnulee(OrderCancelledEvent e) {
        // Livraison absente : exception, nouvelles tentatives puis file des messages en échec
        if (!livraisonService.annulerCommande(e.idCommande(), e.motif() == null ? "Commande annulée" : e.motif())) {
            log.warn("Commande {} annulée trop tard : livraison déjà démarrée ou terminée", e.idCommande());
        }
    }

    private Livraison creer(OrderConfirmedEvent e) {
        // L'adresse de l'entrepôt vient du service Stock
        String origine = lots.trouverLot(e.idLot()).adresseEntrepot();
        Livraison l = new Livraison();
        l.setIdCommande(e.idCommande());
        l.setIdVendeur(e.idVendeur());
        l.setIdClient(e.idClient());
        l.setIdLot(e.idLot());
        l.setQuantiteKg(e.quantiteKg());
        l.setDatePrevue(e.datePrevue() != null ? e.datePrevue() : LocalDate.now().plusDays(1));
        Double distance = estimation.distanceKm(null, null, null, null, null, origine, e.adresseDestination());
        return livraisonService.initialiser(l, origine, e.adresseDestination(), distance);
    }
}
