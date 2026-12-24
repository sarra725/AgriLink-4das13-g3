package com.example.FarmShopService.messaging;

import java.time.LocalDateTime;

public record DeliveryCompletedEvent(

        String idLivraison,

        Long idCommande,

        LocalDateTime dateLivraison,

        String statut

) {
}