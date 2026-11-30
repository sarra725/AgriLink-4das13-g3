package com.agrilink.transport_service.dto;

import com.agrilink.transport_service.enums.StatutValidation;
import jakarta.validation.constraints.NotNull;

public record ValidationRequest(@NotNull StatutValidation statutValidation) {
}
