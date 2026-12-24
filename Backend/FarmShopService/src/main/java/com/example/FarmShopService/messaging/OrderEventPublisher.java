package com.example.FarmShopService.messaging;

import com.example.FarmShopService.config.RabbitConfig;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessageBuilder;
import org.springframework.amqp.core.MessageDeliveryMode;
import org.springframework.amqp.core.MessageProperties;

import org.springframework.amqp.rabbit.core.RabbitTemplate;

import org.springframework.stereotype.Component;

import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import tools.jackson.databind.json.JsonMapper;

@Component
@RequiredArgsConstructor
@Slf4j
public class OrderEventPublisher {

    private final RabbitTemplate rabbitTemplate;

    private final JsonMapper jsonMapper;

    // ==================== PUBLISH AFTER COMMIT ====================

    @TransactionalEventListener(
            phase = TransactionPhase.AFTER_COMMIT
    )
    public void publierCommandeConfirmee(
            OrderConfirmedEvent event
    ) {

        try {

            byte[] body =
                    jsonMapper.writeValueAsBytes(event);

            Message message = MessageBuilder

                    .withBody(body)

                    .setContentType(
                            MessageProperties.CONTENT_TYPE_JSON
                    )

                    .setDeliveryMode(
                            MessageDeliveryMode.PERSISTENT
                    )

                    .build();

            rabbitTemplate.send(

                    RabbitConfig.EXCHANGE,

                    RabbitConfig.RK_ORDER_CONFIRMED,

                    message

            );

            log.info(

                    "order.confirmed envoyé pour commande {}",

                    event.idCommande()

            );

        } catch (RuntimeException exception) {

            log.error(

                    "Impossible de publier order.confirmed pour commande {}",

                    event.idCommande(),

                    exception

            );

        }

    }

}