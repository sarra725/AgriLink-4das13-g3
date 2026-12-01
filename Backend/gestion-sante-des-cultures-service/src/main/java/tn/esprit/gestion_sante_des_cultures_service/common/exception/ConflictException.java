package tn.esprit.gestion_sante_des_cultures_service.common.exception;

/** Conflit avec l'état actuel des données (doublon, suppression protégée...) : renvoyé en 409. */
public class ConflictException extends RuntimeException {

    public ConflictException(String message) {
        super(message);
    }
}
