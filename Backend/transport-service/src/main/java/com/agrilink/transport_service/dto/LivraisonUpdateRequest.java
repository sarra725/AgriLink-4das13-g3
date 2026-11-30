package com.agrilink.transport_service.dto;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record LivraisonUpdateRequest(
        @Positive double quantiteKg,
        @NotNull @FutureOrPresent java.time.LocalDate datePrevue,
        @NotBlank String destination,
        @Positive Double distanceKm) {
}
