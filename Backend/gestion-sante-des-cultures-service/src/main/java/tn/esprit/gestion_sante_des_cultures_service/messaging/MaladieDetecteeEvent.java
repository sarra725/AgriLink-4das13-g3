package tn.esprit.gestion_sante_des_cultures_service.messaging;

import java.time.LocalDateTime;

/**
 * Événement envoyé dans RabbitMQ quand un diagnostic trouve une maladie sur une culture.
 * C'est le CONTRAT avec exploitation-service : ne pas renommer ces champs sans la prévenir.
 * Exchange : agrilink.events - clé : maladie.detectee
 */
public record MaladieDetecteeEvent(
        Long diagnosisId,
        Long userId,            // l'agriculteur (id AuthService)
        Long farmId,            // la ferme (exploitation-service)
        Long cultureId,         // la culture malade (exploitation-service)
        Long plantId,           // la plante (catalogue Santé)
        String plantName,
        Long diseaseId,         // la maladie la plus probable
        String diseaseName,
        Double matchPercentage, // le score, de 0 à 100
        String recommendation,  // le traitement conseillé
        LocalDateTime detecteeLe
) {
}
