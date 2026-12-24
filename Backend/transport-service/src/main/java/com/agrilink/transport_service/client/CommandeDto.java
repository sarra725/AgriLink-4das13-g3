package com.agrilink.transport_service.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.math.BigDecimal;

@JsonIgnoreProperties(ignoreUnknown = true)
public record CommandeDto(
        Long idCommande, String statut, Long idClient, Long idVendeur,
        Long idLot, Double quantiteKg, String adresseLivraison,
        BigDecimal montantTotal) {
}