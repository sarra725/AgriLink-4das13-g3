package com.example.FarmShopService.messaging;

import com.example.FarmShopService.config.RabbitConfig;

import com.example.FarmShopService.entities.Commande;

import com.example.FarmShopService.enumeration.StatutCommande;
import com.example.FarmShopService.enumeration.StatutPayment;
import com.example.FarmShopService.enumeration.TypeNotification;

import com.example.FarmShopService.repositories.CommandeRepository;

import com.example.FarmShopService.Interfservices.INotificationService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.amqp.core.Message;
import org.springframework.amqp.rabbit.annotation.RabbitListener;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import tools.jackson.databind.json.JsonMapper;

@Component
@RequiredArgsConstructor
@Slf4j
public class DeliveryEventListener {

    private final CommandeRepository
            commandeRepository;

    private final INotificationService
            notificationService;

    private final JsonMapper jsonMapper;

    // ==================== RECEIVE EVENT ====================

    @RabbitListener(
            queues = RabbitConfig.QUEUE_DELIVERY_EVENTS
    )
    @Transactional
    public void recevoirEvenement(Message message) {

        String routingKey = message

                .getMessageProperties()

                .getReceivedRoutingKey();

        switch (routingKey) {

            case RabbitConfig.RK_DELIVERY_STARTED -> {

                DeliveryStartedEvent event =
                        jsonMapper.readValue(

                                message.getBody(),

                                DeliveryStartedEvent.class

                        );

                traiterLivraisonDemarree(event);

            }

            case RabbitConfig.RK_DELIVERY_COMPLETED -> {

                DeliveryCompletedEvent event =
                        jsonMapper.readValue(

                                message.getBody(),

                                DeliveryCompletedEvent.class

                        );

                traiterLivraisonTerminee(event);

            }

            default -> throw new IllegalArgumentException(

                    "Événement inconnu : " + routingKey

            );

        }

    }

    // ==================== DELIVERY STARTED ====================

    private void traiterLivraisonDemarree(
            DeliveryStartedEvent event
    ) {

        Commande commande = trouverCommande(

                event.idCommande(),

                event.idLivraison()

        );

        StatutCommande statutActuel =
                commande.getStatut();

        // Ignore duplicate or late events.

        if (statutActuel == StatutCommande.EN_LIVRAISON ||

                statutActuel == StatutCommande.LIVREE) {

            log.info(

                    "delivery.started déjà traité pour commande {}",

                    commande.getId()

            );

            return;

        }

        if (statutActuel != StatutCommande.CONFIRMEE &&

                statutActuel != StatutCommande.EN_PREPARATION) {

            throw new IllegalStateException(

                    "Commande incompatible avec le démarrage"

            );

        }

        // Update order.

        commande.setStatut(
                StatutCommande.EN_LIVRAISON
        );

        commandeRepository.save(commande);

        // Customer notification.

        notificationService.creerNotification(

                commande.getClient().getId(),

                commande.getId(),

                "Your order is on the way",

                "Order #" + commande.getId()
                        + " has been dispatched and is on its way.",

                TypeNotification.LIVRAISON_DEMARREE

        );

        // Farmer notification.

        notificationService.creerNotification(

                commande.getAgriculteur().getId(),

                commande.getId(),

                "Delivery started",

                "The delivery of order #"
                        + commande.getId()
                        + " has started.",

                TypeNotification.LIVRAISON_DEMARREE

        );

        log.info(

                "Commande {} passée automatiquement à EN_LIVRAISON",

                commande.getId()

        );

    }

    // ==================== DELIVERY COMPLETED ====================

    private void traiterLivraisonTerminee(
            DeliveryCompletedEvent event
    ) {

        if (!"LIVREE".equals(event.statut())) {

            throw new IllegalArgumentException(

                    "Statut final de livraison invalide"

            );

        }

        Commande commande = trouverCommande(

                event.idCommande(),

                event.idLivraison()

        );

        StatutCommande statutActuel =
                commande.getStatut();

        // Ignore duplicate events.

        if (statutActuel == StatutCommande.LIVREE) {

            log.info(

                    "delivery.completed déjà traité pour commande {}",

                    commande.getId()

            );

            return;

        }

        if (statutActuel != StatutCommande.EN_LIVRAISON &&

                statutActuel != StatutCommande.EN_PREPARATION &&

                statutActuel != StatutCommande.CONFIRMEE) {

            throw new IllegalStateException(

                    "Commande incompatible avec la livraison finale"

            );

        }

        // Update order.

        commande.setStatut(
                StatutCommande.LIVREE
        );

        commandeRepository.save(commande);

        // Customer notification.

        notificationService.creerNotification(

                commande.getClient().getId(),

                commande.getId(),

                "Order delivered",

                "Your order #" + commande.getId()
                        + " has been successfully delivered.",

                TypeNotification.LIVRAISON_TERMINEE

        );

        // Farmer notification.

        notificationService.creerNotification(

                commande.getAgriculteur().getId(),

                commande.getId(),

                "Delivery completed",

                "Order #" + commande.getId()
                        + " has been delivered to the customer.",

                TypeNotification.LIVRAISON_TERMINEE

        );

        log.info(

                "Commande {} passée automatiquement à LIVREE",

                commande.getId()

        );

    }

    // ==================== FIND ORDER ====================

    private Commande trouverCommande(

            Long commandeId,

            String livraisonId

    ) {

        if (commandeId == null ||

                livraisonId == null ||

                livraisonId.isBlank()) {

            throw new IllegalArgumentException(

                    "Événement de livraison incomplet"

            );

        }

        Commande commande = commandeRepository

                .findByIdForUpdate(commandeId)

                .orElseThrow(() ->

                        new IllegalArgumentException(

                                "Commande introuvable : " + commandeId

                        )

                );

        String adresse =
                commande.getAdresseLivraison();

        if (adresse == null ||

                !adresse.trim()
                        .toUpperCase()
                        .startsWith("DELIVER")) {

            throw new IllegalStateException(

                    "Cette commande ne concerne pas une livraison"

            );

        }

        if (commande.getPayment() == null ||

                commande.getPayment().getStatut()
                        != StatutPayment.REUSSI) {

            throw new IllegalStateException(

                    "La commande doit être payée"

            );

        }

        return commande;

    }

}