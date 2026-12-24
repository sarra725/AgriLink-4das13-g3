package com.example.FarmShopService.messaging;

import com.example.FarmShopService.entities.Commande;
import com.example.FarmShopService.entities.LigneCommande;
import com.example.FarmShopService.entities.OffreProduit;

import com.example.FarmShopService.enumeration.StatutCommande;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;

import java.time.LocalDate;

@Service
@RequiredArgsConstructor
@Slf4j
public class OrderConfirmationEvents {

    private final ApplicationEventPublisher
            eventPublisher;

    // ==================== ORDER CONFIRMED ====================

    public void publierCommandeConfirmee(
            Commande commande
    ) {

        if (commande.getStatut()
                != StatutCommande.CONFIRMEE) {

            return;

        }

        String adresse = commande.getAdresseLivraison();

        // Livraison uniquement.
        // Les commandes COLLECT ne sont pas concernées.

        if (adresse == null ||
                !adresse.trim()
                        .toUpperCase()
                        .startsWith("DELIVER")) {

            return;

        }

        String destination = adresse
                .trim()
                .replaceFirst(
                        "(?i)^DELIVER\\s*-\\s*",
                        ""
                )
                .trim();

        // ==================== VALIDATION ====================

        if (destination.isBlank()) {

            log.warn(
                    "Commande {} : adresse invalide",
                    commande.getId()
            );

            return;

        }

        if (commande.getLignesCommandes() == null ||
                commande.getLignesCommandes().isEmpty()) {

            log.warn(
                    "Commande {} : aucune ligne",
                    commande.getId()
            );

            return;

        }

        Long lotId = null;

        double quantiteKg = 0;

        // ==================== GET LOT INFORMATION ====================

        for (LigneCommande ligne :
                commande.getLignesCommandes()) {

            OffreProduit offre =
                    ligne.getOffreProduit();

            if (offre == null ||
                    offre.getLotId() == null) {

                log.warn(
                        "Commande {} : offre sans lot agricole",
                        commande.getId()
                );

                return;

            }

            if (!"kg".equalsIgnoreCase(offre.getUnite())) {

                log.warn(
                        "Commande {} : unité différente de kg",
                        commande.getId()
                );

                return;

            }

            if (ligne.getQte() == null ||
                    ligne.getQte() <= 0) {

                return;

            }

            if (lotId == null) {

                lotId = offre.getLotId();

            } else if (!lotId.equals(offre.getLotId())) {

                log.warn(
                        "Commande {} : livraison multi-lots non supportée",
                        commande.getId()
                );

                return;

            }

            quantiteKg += ligne.getQte();

        }

        // ==================== SHARED USER IDS ====================

        Long clientId =
                commande.getClient().getAuthUserId();

        Long vendeurId =
                commande.getAgriculteur().getAuthUserId();

        if (clientId == null || vendeurId == null) {

            log.warn(
                    "Commande {} : identifiants AuthService manquants",
                    commande.getId()
            );

            return;

        }

        // ==================== CREATE EVENT ====================

        OrderConfirmedEvent event =
                new OrderConfirmedEvent(

                        commande.getId(),

                        vendeurId,

                        clientId,

                        lotId,

                        quantiteKg,

                        null,

                        destination,

                        LocalDate.now().plusDays(1)

                );

        eventPublisher.publishEvent(event);

        log.info(
                "OrderConfirmedEvent préparé pour commande {}",
                commande.getId()
        );

    }

}