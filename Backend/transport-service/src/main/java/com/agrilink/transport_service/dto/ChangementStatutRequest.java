package com.agrilink.transport_service.dto;

import com.agrilink.transport_service.enums.StatutLivraison;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ChangementStatutRequest(
        @NotNull StatutLivraison nouveauStatut,
        @Size(max = 500) String commentaire) {
}
