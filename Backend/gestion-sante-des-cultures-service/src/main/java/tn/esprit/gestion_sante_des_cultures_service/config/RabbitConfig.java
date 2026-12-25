package tn.esprit.gestion_sante_des_cultures_service.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * RabbitMQ : ce microservice ENVOIE des événements, il n'en reçoit pas.
 * L'exchange agrilink.events est le même que celui de transport-service et publication-service.
 * La file sante.maladie.detectee garde les messages : exploitation-service n'a plus qu'à l'écouter (@RabbitListener).
 */
@Configuration
public class RabbitConfig {

    public static final String EXCHANGE = "agrilink.events";
    public static final String RK_MALADIE_DETECTEE = "maladie.detectee";

    /** La file qui garde les événements MaladieDetectee (durable) : exploitation-service pourra l'écouter. */
    public static final String QUEUE_MALADIE_DETECTEE = "sante.maladie.detectee";

    /** Exchange de type topic, durable : mêmes réglages que dans les autres microservices. */
    @Bean
    public TopicExchange agrilinkEvents() {
        return new TopicExchange(EXCHANGE);
    }

    /**
     * Sans file, un message envoyé dans l'exchange est perdu si personne n'écoute.
     * Cette file durable le garde (compteur « Ready » dans http://localhost:15672) jusqu'à ce qu'un consumer le lise.
     */
    @Bean
    public Queue fileMaladieDetectee() {
        return new Queue(QUEUE_MALADIE_DETECTEE, true);
    }

    /** Relie la file à l'exchange agrilink.events avec la clé maladie.detectee. */
    @Bean
    public Binding liaisonMaladieDetectee(Queue fileMaladieDetectee, TopicExchange agrilinkEvents) {
        return BindingBuilder.bind(fileMaladieDetectee).to(agrilinkEvents).with(RK_MALADIE_DETECTEE);
    }

    /** Les messages partent en JSON (les dates au format ISO, comme dans l'API). */
    @Bean
    public MessageConverter messageConverter(ObjectMapper objectMapper) {
        return new Jackson2JsonMessageConverter(objectMapper);
    }
}
