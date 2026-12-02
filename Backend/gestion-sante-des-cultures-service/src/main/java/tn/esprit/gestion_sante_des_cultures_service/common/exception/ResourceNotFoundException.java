package tn.esprit.gestion_sante_des_cultures_service.common.exception;

/** Ressource introuvable : renvoyée en 404. */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }

    public static ResourceNotFoundException of(String ressource, Long id) {
        return new ResourceNotFoundException(ressource + " introuvable avec l'id " + id);
    }
}
