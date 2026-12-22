package tn.esprit.gestion_sante_des_cultures_service.common.exception;

/** Action interdite, par exemple la ferme d'un autre agriculteur : 403. */
public class AccesRefuseException extends RuntimeException {

    public AccesRefuseException(String message) {
        super(message);
    }
}
