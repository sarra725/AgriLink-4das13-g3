package com.agrilink.transport_service.dto;

import com.agrilink.transport_service.enums.TypeEvenement;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** type : RETARD, PRODUIT_ENDOMMAGE ou ECHEC_LIVRAISON. */
public record IncidentRequest(
        @NotNull TypeEvenement type,
        @NotBlank @Size(max = 500) String commentaire) {
}
