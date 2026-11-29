package com.agrilink.transport_service.enums;

public enum StatutLivraison {

    CREEE, AFFECTEE, EN_COURS, LIVREE, ECHOUEE, ANNULEE;

    /** Transitions autorisées entre statuts. */
    public boolean peutPasserA(StatutLivraison cible) {
        return switch (this) {
            case CREEE -> cible == AFFECTEE || cible == ANNULEE;
            case AFFECTEE -> cible == EN_COURS || cible == CREEE || cible == ANNULEE;
            case EN_COURS -> cible == LIVREE || cible == ECHOUEE;
            default -> false;
        };
    }

    public boolean estFinal() {
        return this == LIVREE || this == ECHOUEE || this == ANNULEE;
    }
}
