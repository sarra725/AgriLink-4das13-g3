package com.agrilink.transport_service.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

// Les champs utiles de la réponse JSON d'Exploitation
@JsonIgnoreProperties(ignoreUnknown = true)
public record LotDto(
        Long id,
        String codeLot,
        String produit,
        Double quantiteDisponible,
        String adresseEntrepot) {
}