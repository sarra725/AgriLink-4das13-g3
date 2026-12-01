package tn.esprit.gestion_sante_des_cultures_service.diagnostic;

import java.util.List;

/**
 * Résultat de l'évaluation d'une règle sur les réponses de l'agriculteur.
 *
 * @param rule        règle évaluée
 * @param matched     true si la maladie est retenue
 * @param confidence  score de confiance entre 0 et 100
 * @param satisfied   conditions remplies
 * @param unsatisfied conditions contredites par les réponses
 * @param unanswered  conditions sans réponse
 */
public record RuleEvaluation(
        RuleInput rule,
        boolean matched,
        double confidence,
        List<ConditionInput> satisfied,
        List<ConditionInput> unsatisfied,
        List<ConditionInput> unanswered
) {
    public RuleEvaluation {
        satisfied = List.copyOf(satisfied);
        unsatisfied = List.copyOf(unsatisfied);
        unanswered = List.copyOf(unanswered);
    }
}
