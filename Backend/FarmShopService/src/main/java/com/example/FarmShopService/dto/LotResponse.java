package com.example.FarmShopService.dto;


import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.time.LocalDate;

@JsonIgnoreProperties(ignoreUnknown = true)
public record LotResponse(

        Long id,

        String codeLot,

        String produit,

        Double quantite,

        Double quantiteDisponible,

        double quantiteReservee,

        String qualite,

        LocalDate dateLimiteConservation,

        boolean expire,

        Long idRecolte,

        Long idEntrepot,

        String nomEntrepot,

        String adresseEntrepot,

        Long idFerme

) {
}
