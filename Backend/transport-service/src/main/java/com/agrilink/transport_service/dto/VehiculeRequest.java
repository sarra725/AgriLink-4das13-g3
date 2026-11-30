
package com.agrilink.transport_service.dto;

import com.agrilink.transport_service.enums.StatutVehicule;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record VehiculeRequest(

        @NotBlank
        String transporteurId,

        @NotBlank
        String numeroImmatriculation,

        @NotNull
        @Positive
        Double capaciteKg,

        StatutVehicule statut

) {
}
