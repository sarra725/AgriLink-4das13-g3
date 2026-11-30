package com.agrilink.transport_service.messaging;

import java.time.LocalDateTime;

public record DeliveryFailedEvent(String idLivraison, Long idCommande, String motif, LocalDateTime dateIncident) {
}
