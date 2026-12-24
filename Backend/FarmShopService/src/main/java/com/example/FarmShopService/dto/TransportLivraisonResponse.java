package com.example.FarmShopService.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.math.BigDecimal;
import java.time.LocalDate;

@JsonIgnoreProperties(ignoreUnknown = true)
public record TransportLivraisonResponse(

        String id,

        Long idCommande,

        Long idLot,

        Long idClient,

        Long idVendeur,

        Double quantiteKg,

        LocalDate datePrevue,

        String statut,

        BigDecimal coutEstime,

        ItineraireResponse itineraire

) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ItineraireResponse(

            String id,

            String origine,

            String destination,

            Double distanceKm,

            Integer dureeEstimeeMinutes

    ) {
    }

}