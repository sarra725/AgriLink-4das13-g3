package tn.esprit.gestion_sante_des_cultures_service.diagnostic;

import org.junit.jupiter.api.Test;
import tn.esprit.gestion_sante_des_cultures_service.entity.enums.MatchType;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/** Test unitaire du moteur : pas de Spring, pas de base de données. */
class DiagnosticEngineTest {

    private final DiagnosticEngine engine = new DiagnosticEngine();

    private static ConditionInput present(long symptomId, String name, double weight) {
        return new ConditionInput(symptomId, name, true, weight, false);
    }

    private final RuleInput mildiou = new RuleInput(1L, 10L, "Mildiou", MatchType.ANY, 50, List.of(
            present(1, "Duvet blanc", 3), present(2, "Taches brunes", 2), present(3, "Jaunissement", 1)));

    private final RuleInput fusariose = new RuleInput(2L, 20L, "Fusariose", MatchType.ALL, 0, List.of(
            present(4, "Flétrissement", 2), present(5, "Brunissement des vaisseaux", 3)));

    @Test
    void anyRule_isMatched_whenWeightedScoreReachesMinimum() {
        RuleEvaluation e = engine.evaluate(mildiou, Map.of(1L, true, 2L, true, 3L, false));

        assertThat(e.matched()).isTrue();
        assertThat(e.confidence()).isEqualTo(83.33); // (3 + 2) / 6
        assertThat(e.satisfied()).hasSize(2);
        assertThat(e.unsatisfied()).hasSize(1);
    }

    @Test
    void anyRule_isRejected_whenScoreIsBelowMinimum() {
        RuleEvaluation e = engine.evaluate(mildiou, Map.of(1L, false, 2L, false, 3L, true));

        assertThat(e.confidence()).isEqualTo(16.67); // 1 / 6
        assertThat(e.matched()).isFalse();
    }

    @Test
    void allRule_isRejected_whenOneConditionIsContradicted() {
        RuleEvaluation e = engine.evaluate(fusariose, Map.of(4L, true, 5L, false));

        assertThat(e.matched()).isFalse();
    }

    @Test
    void allRule_isMatched_whenEveryConditionIsSatisfied() {
        RuleEvaluation e = engine.evaluate(fusariose, Map.of(4L, true, 5L, true));

        assertThat(e.matched()).isTrue();
        assertThat(e.confidence()).isEqualTo(100.0);
    }

    @Test
    void diagnose_keepsOnlyMatchedRules_sortedByConfidence() {
        Map<Long, Boolean> answers = Map.of(1L, true, 2L, false, 3L, true, 4L, true, 5L, true);

        List<RuleEvaluation> result = engine.diagnose(List.of(mildiou, fusariose), answers);

        assertThat(result).extracting(e -> e.rule().diseaseName()).containsExactly("Fusariose", "Mildiou");
    }

    @Test
    void explanation_listsMatchingAndContradictingSymptoms() {
        RuleEvaluation e = engine.evaluate(mildiou, Map.of(1L, true, 2L, true, 3L, false));

        String text = new ExplanationBuilder().build(e);

        assertThat(text).startsWith("Maladie suspectée : Mildiou")
                .contains("Symptômes concordants : Duvet blanc, Taches brunes.")
                .contains("Symptômes contradictoires : Jaunissement.");
    }
}
