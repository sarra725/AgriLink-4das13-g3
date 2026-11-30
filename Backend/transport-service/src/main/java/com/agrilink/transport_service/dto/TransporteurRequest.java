package com.agrilink.transport_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.List;

/**
 * Création / modification d'un profil transporteur.
 * Le statut de validation n'est plus modifiable ici : il passe par
 * PATCH /transporteurs/{id}/validation (opération de l'administrateur).
 */
public record TransporteurRequest(
        @NotNull Long idUtilisateur,
        @NotBlank String telephone,
        @NotBlank String nomEntreprise,
        List<String> zonesCouverture,
        Boolean disponible
) {
}
