package com.agrilink.transport_service.dto;

import com.agrilink.transport_service.enums.StatutLivraison;
import com.agrilink.transport_service.model.EvenementSuivi;

import java.util.List;


public record SuiviResponse(String idLivraison, StatutLivraison statutActuel, List<EvenementSuivi> evenements) {
}
