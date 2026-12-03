package com.agrilink.publication.messaging;

import java.time.LocalDateTime;

public record PublicationCreatedEvent(
        Long postId,
        Long userId,
        String titre,
        LocalDateTime datePublication
) {
}
