package com.example.FarmShopService.dto;

public record SuiviCommandeResponse(

        Long commandeId,

        TransportLivraisonResponse livraison,

        TransportSuiviResponse suivi

) {
}
