package com.agrilink.transport_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record ConfirmationRequest(
        @NotBlank @Pattern(regexp = "\\d{6}", message = "le code contient 6 chiffres") String code) {
}
