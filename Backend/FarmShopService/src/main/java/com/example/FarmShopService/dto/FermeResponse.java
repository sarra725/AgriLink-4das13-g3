package com.example.FarmShopService.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record FermeResponse(

        Long id,

        String nom,

        String adresse,

        String gouvernorat,

        Long idAgriculteur

) {
}