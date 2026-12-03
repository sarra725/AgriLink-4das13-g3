package com.agrilink.transport_service.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record LotDto(Long id, String adresseEntrepot) {
}
