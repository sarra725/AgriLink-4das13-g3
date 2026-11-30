
package com.agrilink.transport_service.dto;

import com.agrilink.transport_service.enums.StatutLivraison;
import com.agrilink.transport_service.enums.TypeEvenement;

import java.time.LocalDateTime;

public record EvenementResponse(
        String id,
        TypeEvenement type,
        StatutLivraison nouveauStatut,
        String commentaire,
        LocalDateTime dateHeureEvenement
) {
}
