package tn.esprit.gestion_sante_des_cultures_service.common.exception;

/** Un autre service a répondu, mais son JSON ne correspond pas à notre DTO : 502. */
public class ReponseIllisibleException extends RuntimeException {
    public ReponseIllisibleException(String message) {
        super(message);
    }
}
