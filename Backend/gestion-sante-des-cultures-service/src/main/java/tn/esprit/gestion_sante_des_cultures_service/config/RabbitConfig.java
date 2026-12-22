package tn.esprit.gestion_sante_des_cultures_service.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * RabbitMQ : ce microservice ENVOIE des événements, il n'en reçoit pas.
 * L'exchange agrilink.events est le même que celui de transport-service et publication-service.
 * C'est exploitation-service qui crée SA file et la relie à la clé maladie.detectee.
 */
@Configuration
public class RabbitConfig {

    public static final String EXCHANGE = "agrilink.events";
    public static final String RK_MALADIE_DETECTEE = "maladie.detectee";

    /** Exchange de type topic, durable : mêmes réglages que dans les autres microservices. */
    @Bean
    public TopicExchange agrilinkEvents() {
        return new TopicExchange(EXCHANGE);
    }

    /** Les messages partent en JSON (les dates au format ISO, comme dans l'API). */
    @Bean
    public MessageConverter messageConverter(ObjectMapper objectMapper) {
        return new Jackson2JsonMessageConverter(objectMapper);
    }
}
