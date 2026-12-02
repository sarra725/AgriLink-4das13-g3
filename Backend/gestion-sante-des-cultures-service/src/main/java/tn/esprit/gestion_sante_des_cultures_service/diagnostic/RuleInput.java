package tn.esprit.gestion_sante_des_cultures_service.diagnostic;

import tn.esprit.gestion_sante_des_cultures_service.entity.enums.MatchType;

import java.util.List;

/**
 * Une règle de maladie prête à être évaluée par le moteur.
 *
 * @param ruleId        identifiant de la règle
 * @param diseaseId     maladie suspectée si la règle est satisfaite
 * @param diseaseName   nom de la maladie (pour l'explication)
 * @param matchType     ALL = toutes les conditions, ANY = au moins une
 * @param minConfidence score minimal (0-100) pour retenir la maladie
 * @param conditions    conditions de la règle
 */
public record RuleInput(
        Long ruleId,
        Long diseaseId,
        String diseaseName,
        MatchType matchType,
        double minConfidence,
        List<ConditionInput> conditions
) {
    public RuleInput {
        conditions = conditions == null ? List.of() : List.copyOf(conditions);
    }
}
