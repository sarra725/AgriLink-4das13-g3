package com.example.FarmShopService.config;

import org.springframework.amqp.core.*;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitConfig {

    // ==================== MAIN EXCHANGE ====================

    public static final String EXCHANGE =
            "agrilink.events";

    // ==================== ASYNC 1 ====================

    public static final String RK_ORDER_CONFIRMED =
            "order.confirmed";

    // ==================== ASYNC 2 ====================

    public static final String QUEUE_DELIVERY_EVENTS =
            "farmshop.delivery-events";

    public static final String RK_DELIVERY_STARTED =
            "delivery.started";

    public static final String RK_DELIVERY_COMPLETED =
            "delivery.completed";

    // ==================== DEAD LETTER ====================

    public static final String DLX =
            "farmshop.dlx";

    public static final String QUEUE_DEAD =
            "farmshop.dead-letters";

    // ==================== EXCHANGE DECLARATION ====================

    @Bean
    public TopicExchange agrilinkEventsExchange() {

        return new TopicExchange(
                EXCHANGE,
                true,
                false
        );

    }

    // ==================== DELIVERY TOPOLOGY ====================

    @Bean
    public Declarables farmShopDeliveryTopology() {

        TopicExchange events =
                agrilinkEventsExchange();

        TopicExchange deadLetterExchange =
                new TopicExchange(DLX);

        Queue deliveryQueue = QueueBuilder

                .durable(QUEUE_DELIVERY_EVENTS)

                .deadLetterExchange(DLX)

                .build();

        Queue deadLetterQueue = QueueBuilder

                .durable(QUEUE_DEAD)

                .build();

        Binding startedBinding = BindingBuilder

                .bind(deliveryQueue)

                .to(events)

                .with(RK_DELIVERY_STARTED);

        Binding completedBinding = BindingBuilder

                .bind(deliveryQueue)

                .to(events)

                .with(RK_DELIVERY_COMPLETED);

        Binding deadLetterBinding = BindingBuilder

                .bind(deadLetterQueue)

                .to(deadLetterExchange)

                .with("#");

        return new Declarables(

                deliveryQueue,

                deadLetterExchange,

                deadLetterQueue,

                startedBinding,

                completedBinding,

                deadLetterBinding

        );

    }

}