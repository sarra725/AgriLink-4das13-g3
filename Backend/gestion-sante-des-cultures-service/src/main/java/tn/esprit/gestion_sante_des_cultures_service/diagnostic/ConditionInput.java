package tn.esprit.gestion_sante_des_cultures_service.diagnostic;

/**
 * Une condition d'une règle, détachée de JPA.
 *
 * @param symptomId       symptôme concerné
 * @param symptomName     nom du symptôme (pour l'explication)
 * @param expectedPresent true = le symptôme doit être présent, false = absent
 * @param weight          poids dans le calcul du score
 * @param required        si true, la règle échoue quand la condition n'est pas remplie
 */
public record ConditionInput(
        Long symptomId,
        String symptomName,
        boolean expectedPresent,
        double weight,
        boolean required
) {
}
