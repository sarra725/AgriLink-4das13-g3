package com.agrilink.transport_service.messaging;

import java.time.LocalDateTime;

public record DeliveryStartedEvent(String idLivraison, Long idCommande, LocalDateTime dateDepart, String  idTransporteur) {
}
