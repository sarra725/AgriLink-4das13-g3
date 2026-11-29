package com.agrilink.transport_service.dto;

import com.agrilink.transport_service.enums.StatutVehicule;
import jakarta.validation.constraints.NotNull;

public record StatutVehiculeRequest(@NotNull StatutVehicule statut) {
}
