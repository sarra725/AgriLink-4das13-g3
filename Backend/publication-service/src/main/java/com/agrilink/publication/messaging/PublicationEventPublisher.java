package com.agrilink.publication.messaging;

import com.agrilink.publication.config.RabbitConfig;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.core.MessageDeliveryMode;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class PublicationEventPublisher {

    private final RabbitTemplate rabbitTemplate;

    public void publishPublicationCreated(PublicationCreatedEvent event) {
        log.info("Publishing PublicationCreated event for postId={} userId={}", event.postId(), event.userId());
        try {
            rabbitTemplate.convertAndSend(
                    RabbitConfig.EVENTS_EXCHANGE,
                    RabbitConfig.PUBLICATION_CREATED_ROUTING_KEY,
                    event,
                    message -> {
                        message.getMessageProperties().setDeliveryMode(MessageDeliveryMode.PERSISTENT);
                        return message;
                    }
            );
        } catch (AmqpException ex) {
            log.warn("RabbitMQ unavailable, skipping PublicationCreated event for postId={}: {}", event.postId(), ex.getMessage());
        }
    }
}
