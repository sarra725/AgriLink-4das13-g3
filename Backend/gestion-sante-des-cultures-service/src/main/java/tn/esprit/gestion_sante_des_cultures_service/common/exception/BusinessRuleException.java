package tn.esprit.gestion_sante_des_cultures_service.common.exception;

/** Règle métier non respectée : renvoyée en 400. */
public class BusinessRuleException extends RuntimeException {

    public BusinessRuleException(String message) {
        super(message);
    }
}
