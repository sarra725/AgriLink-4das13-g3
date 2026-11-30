
package com.agrilink.transport_service.dto;

import com.agrilink.transport_service.enums.StatutLivraison;
import com.agrilink.transport_service.model.Itineraire;
import com.agrilink.transport_service.model.Livraison;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Le code de confirmation n'est volontairement pas exposé ici. */
public record LivraisonResponse(
        String id,
        Long idCommande,
        Long idLot,
        Long idClient,
        Long idVendeur,
        double quantiteKg,
        LocalDate datePrevue,
        StatutLivraison statut,
        BigDecimal coutEstime,
        Itineraire itineraire
) {

    public static LivraisonResponse de(Livraison l) {
        return new LivraisonResponse(
                l.getId(),
                l.getIdCommande(),
                l.getIdLot(),
                l.getIdClient(),
                l.getIdVendeur(),
                l.getQuantiteKg(),
                l.getDatePrevue(),
                l.getStatut(),
                l.getCoutEstime(),
                l.getItineraire()
        );
    }
}
