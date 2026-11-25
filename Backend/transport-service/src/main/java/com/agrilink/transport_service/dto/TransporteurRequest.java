package com.agrilink.transport_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record TransporteurRequest(
        @NotNull Long idUtilisateur,
        @NotBlank String telephone,
        @NotBlank String nomEntreprise) {
}