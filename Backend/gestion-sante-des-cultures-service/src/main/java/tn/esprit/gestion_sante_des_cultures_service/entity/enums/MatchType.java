package tn.esprit.gestion_sante_des_cultures_service.entity.enums;

/** Façon de combiner les conditions d'une règle de maladie. */
public enum MatchType {
    ALL, // toutes les conditions doivent être remplies
    ANY  // au moins une condition doit être remplie
}
