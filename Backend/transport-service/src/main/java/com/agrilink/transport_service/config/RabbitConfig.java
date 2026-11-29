package com.agrilink.transport_service.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Declarables;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.core.TopicExchange;

import org.springframework.amqp.support.converter.JacksonJavaTypeMapper;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import tools.jackson.databind.json.JsonMapper;

@Configuration
public class RabbitConfig {

    public static final String EXCHANGE = "agrilink.events";
    public static final String DLX = "agrilink.dlx";

    public static final String QUEUE_ORDER_CONFIRMED =
            "transport.order-confirmed";

    public static final String QUEUE_ORDER_CANCELLED =
            "transport.order-cancelled";

    public static final String QUEUE_DEAD =
            "transport.dead-letters";

    public static final String RK_ORDER_CONFIRMED =
            "order.confirmed";

    public static final String RK_ORDER_CANCELLED =
            "order.cancelled";

    public static final String RK_DELIVERY_STARTED =
            "delivery.started";

    public static final String RK_DELIVERY_COMPLETED =
            "delivery.completed";

    public static final String RK_DELIVERY_FAILED =
            "delivery.failed";

    @Bean
    public Declarables topologie() {

        TopicExchange events = new TopicExchange(EXCHANGE);
        TopicExchange dlx = new TopicExchange(DLX);

        Queue confirmees = file(QUEUE_ORDER_CONFIRMED);
        Queue annulees = file(QUEUE_ORDER_CANCELLED);

        Queue mortes = QueueBuilder
                .durable(QUEUE_DEAD)
                .build();

        Binding b1 = BindingBuilder
                .bind(confirmees)
                .to(events)
                .with(RK_ORDER_CONFIRMED);

        Binding b2 = BindingBuilder
                .bind(annulees)
                .to(events)
                .with(RK_ORDER_CANCELLED);

        Binding b3 = BindingBuilder
                .bind(mortes)
                .to(dlx)
                .with("#");

        return new Declarables(
                events,
                dlx,
                confirmees,
                annulees,
                mortes,
                b1,
                b2,
                b3
        );
    }

    @Bean
    public MessageConverter messageConverter(JsonMapper jsonMapper) {

        JacksonJsonMessageConverter converter =
                new JacksonJsonMessageConverter(jsonMapper);

        converter.setTypePrecedence(
                JacksonJavaTypeMapper.TypePrecedence.INFERRED
        );

        return converter;
    }

    private static Queue file(String nom) {

        return QueueBuilder
                .durable(nom)
                .deadLetterExchange(DLX)
                .build();
    }
}