package tn.esprit.gestion_sante_des_cultures_service.diagnostic;

import org.springframework.stereotype.Component;
import tn.esprit.gestion_sante_des_cultures_service.entity.enums.MatchType;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

/**
 * Moteur de règles : compare les réponses de l'agriculteur aux règles des maladies.
 * Ne dépend pas de JPA, ce qui le rend facile à tester.
 */
@Component
public class DiagnosticEngine {

    /**
     * Évalue toutes les règles et renvoie celles qui sont retenues, de la plus probable à la moins probable.
     *
     * @param rules   règles à évaluer
     * @param answers réponses : symptomId -> true (présent) / false (absent)
     */
    public List<RuleEvaluation> diagnose(List<RuleInput> rules, Map<Long, Boolean> answers) {
        return rules.stream()
                .map(rule -> evaluate(rule, answers))
                .filter(RuleEvaluation::matched)
                .sorted(Comparator.comparingDouble(RuleEvaluation::confidence).reversed())
                .toList();
    }

    /** Évalue une seule règle. */
    public RuleEvaluation evaluate(RuleInput rule, Map<Long, Boolean> answers) {
        List<ConditionInput> satisfied = new ArrayList<>();
        List<ConditionInput> unsatisfied = new ArrayList<>();
        List<ConditionInput> unanswered = new ArrayList<>();

        double totalWeight = 0;
        double satisfiedWeight = 0;

        for (ConditionInput condition : rule.conditions()) {
            totalWeight += condition.weight();
            Boolean answer = answers.get(condition.symptomId());

            if (answer == null) {
                unanswered.add(condition);
            } else if (answer == condition.expectedPresent()) {
                satisfied.add(condition);
                satisfiedWeight += condition.weight();
            } else {
                unsatisfied.add(condition);
            }
        }

        double confidence = totalWeight > 0 ? round(satisfiedWeight / totalWeight * 100) : 0;

        boolean requiredMissing = rule.conditions().stream()
                .filter(ConditionInput::required)
                .anyMatch(c -> !satisfied.contains(c));

        boolean matched;
        if (requiredMissing || rule.conditions().isEmpty()) {
            matched = false;
        } else if (rule.matchType() == MatchType.ANY) {
            matched = !satisfied.isEmpty() && confidence >= rule.minConfidence();
        } else { // ALL
            matched = unsatisfied.isEmpty() && confidence >= rule.minConfidence();
        }

        return new RuleEvaluation(rule, matched, confidence, satisfied, unsatisfied, unanswered);
    }

    private static double round(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
