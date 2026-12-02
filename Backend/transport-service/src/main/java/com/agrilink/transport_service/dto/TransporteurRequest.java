package com.agrilink.transport_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.List;

/**
 * Création / modification d'un profil transporteur.
 * nom, prenom et email viennent de User (facultatifs pour l'instant).
 * Le statut de validation passe par PATCH /transporteurs/{id}/validation.
 */
public record TransporteurRequest(
        @NotNull Long idUtilisateur,
        String nom,
        String prenom,
        String email,
        @NotBlank String telephone,
        @NotBlank String nomEntreprise,
        List<String> zonesCouverture,
        Boolean disponible
) {
}