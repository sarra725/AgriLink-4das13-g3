package tn.esprit.gestion_sante_des_cultures_service.common.exception;

/** Un autre service (exploitation-service) ne répond pas : 503. */
public class ServiceIndisponibleException extends RuntimeException {

    public ServiceIndisponibleException(String message) {
        super(message);
    }
}
