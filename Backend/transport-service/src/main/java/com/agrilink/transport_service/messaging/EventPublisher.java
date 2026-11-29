
package com.agrilink.transport_service.messaging;

import java.time.LocalDateTime;

import com.agrilink.transport_service.config.RabbitConfig;
import com.agrilink.transport_service.model.AffectationLivraison;
import com.agrilink.transport_service.model.Livraison;
import com.agrilink.transport_service.model.Vehicule;
import com.agrilink.transport_service.repository.AffectationRepository;
import com.agrilink.transport_service.repository.VehiculeRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

@Component
public class EventPublisher {

    private static final Logger log =
            LoggerFactory.getLogger(EventPublisher.class);

    private final RabbitTemplate rabbit;
    private final AffectationRepository affectations;
    private final VehiculeRepository vehicules;

    public EventPublisher(
            RabbitTemplate rabbit,
            AffectationRepository affectations,
            VehiculeRepository vehicules) {

        this.rabbit = rabbit;
        this.affectations = affectations;
        this.vehicules = vehicules;
    }

    // LIVRAISON DEMARREE
    public void livraisonDemarree(Livraison l) {

        String transporteurId = affectations
                .findByIdLivraisonAndActifTrue(l.getId())
                .map(AffectationLivraison::getIdVehicule)
                .flatMap(vehicules::findById)
                .map(Vehicule::getTransporteurId)
                .orElse(null);

        publier(
                RabbitConfig.RK_DELIVERY_STARTED,
                new DeliveryStartedEvent(
                        l.getId(),
                        l.getIdCommande(),
                        LocalDateTime.now(),
                        transporteurId
                )
        );
    }

    // LIVRAISON TERMINEE
    public void livraisonTerminee(Livraison l) {

        publier(
                RabbitConfig.RK_DELIVERY_COMPLETED,
                new DeliveryCompletedEvent(
                        l.getId(),
                        l.getIdCommande(),
                        LocalDateTime.now(),
                        l.getStatut().name()
                )
        );
    }

    // LIVRAISON ECHOUEE
    public void livraisonEchouee(Livraison l, String motif) {

        publier(
                RabbitConfig.RK_DELIVERY_FAILED,
                new DeliveryFailedEvent(
                        l.getId(),
                        l.getIdCommande(),
                        motif,
                        LocalDateTime.now()
                )
        );
    }

    // PUBLICATION RABBITMQ
    private void publier(String cle, Object message) {

        try {
            rabbit.convertAndSend(
                    RabbitConfig.EXCHANGE,
                    cle,
                    message
            );

            log.info("Événement publié : {} {}", cle, message);

        } catch (AmqpException e) {

            log.error(
                    "Événement NON publié : {} {}",
                    cle,
                    message,
                    e
            );
        }
    }
}
