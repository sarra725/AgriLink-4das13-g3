package tn.esprit.gestion_sante_des_cultures_service.diagnostic;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.stream.Collectors;

/** Construit un texte lisible expliquant pourquoi une maladie a été (ou non) retenue. */
@Component
public class ExplanationBuilder {

    public String build(RuleEvaluation evaluation) {
        RuleInput rule = evaluation.rule();
        StringBuilder sb = new StringBuilder();

        sb.append(evaluation.matched() ? "Maladie suspectée : " : "Maladie écartée : ")
                .append(rule.diseaseName())
                .append(" (confiance ").append(evaluation.confidence()).append(" %).");

        appendLine(sb, "Symptômes concordants", evaluation.satisfied());
        appendLine(sb, "Symptômes contradictoires", evaluation.unsatisfied());
        appendLine(sb, "Symptômes non renseignés", evaluation.unanswered());

        return sb.toString();
    }

    public List<String> buildAll(List<RuleEvaluation> evaluations) {
        return evaluations.stream().map(this::build).toList();
    }

    private static void appendLine(StringBuilder sb, String label, List<ConditionInput> conditions) {
        if (conditions.isEmpty()) {
            return;
        }
        String list = conditions.stream()
                .map(c -> (c.expectedPresent() ? "" : "absence de ") + c.symptomName())
                .collect(Collectors.joining(", "));
        sb.append('\n').append(label).append(" : ").append(list).append('.');
    }
}
