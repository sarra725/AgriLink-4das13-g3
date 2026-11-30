package com.agrilink.transport_service.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/** Réponse attendue du service Exploitation : à valider avec ton collègue. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record LotDto(Long id, String adresseEntrepot) {
}
