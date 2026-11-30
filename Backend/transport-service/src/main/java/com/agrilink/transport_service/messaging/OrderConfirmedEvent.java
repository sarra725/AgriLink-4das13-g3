package com.agrilink.transport_service.messaging;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.time.LocalDate;

/** Contrat à valider avec le service Marché. datePrevue est facultative. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record OrderConfirmedEvent(Long idCommande, Long idVendeur, Long idClient, Long idLot, double quantiteKg,
                                  String adresseDepart, String adresseDestination, LocalDate datePrevue) {
}
