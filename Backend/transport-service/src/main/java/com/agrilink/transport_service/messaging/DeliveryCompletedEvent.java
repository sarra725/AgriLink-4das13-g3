package com.agrilink.transport_service.messaging;

import java.time.LocalDateTime;

public record DeliveryCompletedEvent(String idLivraison, Long idCommande, LocalDateTime dateLivraison, String statut) {
}
