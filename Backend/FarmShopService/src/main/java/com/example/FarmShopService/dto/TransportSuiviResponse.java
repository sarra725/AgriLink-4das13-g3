package com.example.FarmShopService.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.time.LocalDateTime;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record TransportSuiviResponse(

        String idLivraison,

        String statutActuel,

        List<EvenementResponse> evenements

) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record EvenementResponse(

            String id,

            String type,

            String nouveauStatut,

            String commentaire,

            LocalDateTime dateHeureEvenement

    ) {
    }

}