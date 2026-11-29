package com.agrilink.transport_service.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/** distanceKm et les coordonnées sont facultatives (voir EstimationService). */
public record LivraisonRequest(
        @NotNull @Positive Long idCommande,
        @NotNull @Positive Long idLot,
        @NotNull @Positive Long idClient,
        @Positive Long idVendeur,
        @Positive double quantiteKg,
        @NotNull @FutureOrPresent java.time.LocalDate datePrevue,
        @NotBlank String destination,
        @Positive Double distanceKm,
        @DecimalMin("-90") @DecimalMax("90") Double origineLatitude,
        @DecimalMin("-180") @DecimalMax("180") Double origineLongitude,
        @DecimalMin("-90") @DecimalMax("90") Double destinationLatitude,
        @DecimalMin("-180") @DecimalMax("180") Double destinationLongitude) {
}
