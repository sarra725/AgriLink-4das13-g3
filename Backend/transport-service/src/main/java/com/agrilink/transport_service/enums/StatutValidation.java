package com.agrilink.transport_service.enums;


public enum StatutValidation {
    EN_ATTENTE,   // profil créé, pas encore vérifié par l'administrateur
    VALIDE,       // approuvé : peut recevoir des livraisons
    REFUSE        // rejeté par l'administrateur
}