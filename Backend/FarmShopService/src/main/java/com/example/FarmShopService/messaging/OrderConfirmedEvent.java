package com.example.FarmShopService.messaging;

import java.time.LocalDate;

public record OrderConfirmedEvent(

        Long idCommande,

        Long idVendeur,

        Long idClient,

        Long idLot,

        double quantiteKg,

        String adresseDepart,

        String adresseDestination,

        LocalDate datePrevue

) {
}