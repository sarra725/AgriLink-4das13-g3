package tn.esprit.gestion_sante_des_cultures_service.messaging;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tn.esprit.gestion_sante_des_cultures_service.config.RabbitConfig;
import tn.esprit.gestion_sante_des_cultures_service.dto.DiagnosisResponse;
import tn.esprit.gestion_sante_des_cultures_service.dto.DiagnosisResultResponse;

import java.time.LocalDateTime;

/**
 * Envoie l'événement MaladieDetectee (communication asynchrone avec exploitation-service).
 * L'agriculteur n'attend pas : si RabbitMQ est éteint, son diagnostic est quand même enregistré.
 */
@Component
public class MaladieDetecteePublisher {

    private static final Logger log = LoggerFactory.getLogger(MaladieDetecteePublisher.class);

    private final RabbitTemplate rabbitTemplate;
    private final boolean actif;

    public MaladieDetecteePublisher(RabbitTemplate rabbitTemplate,
                                    @Value("${agrilink.rabbitmq.enabled:true}") boolean actif) {
        this.rabbitTemplate = rabbitTemplate;
        this.actif = actif;
    }

    public void publier(DiagnosisResponse diagnostic) {
        // 1. Rien à envoyer : RabbitMQ désactivé, pas de culture, ou aucune maladie trouvée
        if (!actif || diagnostic.cultureId() == null || diagnostic.results().isEmpty()) {
            return;
        }

        // 2. La maladie la plus probable (les résultats sont déjà triés, la meilleure d'abord)
        DiagnosisResultResponse meilleure = diagnostic.results().get(0);
        MaladieDetecteeEvent evenement = new MaladieDetecteeEvent(
                diagnostic.id(),
                diagnostic.userId(),
                diagnostic.farmId(),
                diagnostic.cultureId(),
                diagnostic.plantId(),
                diagnostic.plantName(),
                meilleure.diseaseId(),
                meilleure.diseaseName(),
                meilleure.matchPercentage(),
                meilleure.recommendation(),
                LocalDateTime.now());

        // 3. Envoi dans l'exchange agrilink.events avec la clé maladie.detectee
        try {
            rabbitTemplate.convertAndSend(RabbitConfig.EXCHANGE, RabbitConfig.RK_MALADIE_DETECTEE, evenement);
            log.info("MaladieDetectee envoyé : diagnostic {}, culture {}, {}",
                    diagnostic.id(), diagnostic.cultureId(), meilleure.diseaseName());
        } catch (AmqpException e) {
            log.warn("MaladieDetectee non envoyé (RabbitMQ indisponible) pour le diagnostic {} : {}",
                    diagnostic.id(), e.getMessage());
        }
    }
}
