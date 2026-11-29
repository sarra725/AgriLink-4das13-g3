package com.agrilink.transport_service.dto;

import jakarta.validation.constraints.NotBlank;

public record AffectationManuelleRequest(

        @NotBlank(message = "L'identifiant du véhicule est obligatoire")
        String idVehicule

) {
}