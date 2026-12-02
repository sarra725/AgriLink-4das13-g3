package com.agrilink.publication.config;

import org.springframework.amqp.core.*;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitConfig {

    public static final String EVENTS_EXCHANGE = "agrilink.events";
    public static final String DLX_EXCHANGE = "agrilink.dlx";
    public static final String PUBLICATION_CREATED_QUEUE = "publication.created";
    public static final String PUBLICATION_CREATED_ROUTING_KEY = "publication.created";
    public static final String DEAD_LETTERS_QUEUE = "publication.dead-letters";

    @Bean
    public TopicExchange agrilinkEventsExchange() {
        return ExchangeBuilder.topicExchange(EVENTS_EXCHANGE).durable(true).build();
    }

    @Bean
    public TopicExchange agrilinkDlxExchange() {
        return ExchangeBuilder.topicExchange(DLX_EXCHANGE).durable(true).build();
    }

    @Bean
    public Queue publicationCreatedQueue() {
        return QueueBuilder.durable(PUBLICATION_CREATED_QUEUE)
                .withArgument("x-dead-letter-exchange", DLX_EXCHANGE)
                .build();
    }

    @Bean
    public Queue publicationDeadLettersQueue() {
        return QueueBuilder.durable(DEAD_LETTERS_QUEUE).build();
    }

    @Bean
    public Binding publicationCreatedBinding(Queue publicationCreatedQueue, TopicExchange agrilinkEventsExchange) {
        return BindingBuilder.bind(publicationCreatedQueue)
                .to(agrilinkEventsExchange)
                .with(PUBLICATION_CREATED_ROUTING_KEY);
    }

    @Bean
    public Binding publicationDeadLettersBinding(Queue publicationDeadLettersQueue, TopicExchange agrilinkDlxExchange) {
        return BindingBuilder.bind(publicationDeadLettersQueue)
                .to(agrilinkDlxExchange)
                .with("#");
    }

    @Bean
    public MessageConverter jackson2JsonMessageConverter() {
        return new Jackson2JsonMessageConverter();
    }
}
