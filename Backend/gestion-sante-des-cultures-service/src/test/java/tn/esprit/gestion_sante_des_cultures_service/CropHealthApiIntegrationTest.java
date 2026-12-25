package tn.esprit.gestion_sante_des_cultures_service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Tests d'intégration des contrôleurs avec MockMvc, sur une base H2 en mémoire (pas besoin de PostgreSQL ni d'Eureka).
 * exploitation-service est remplacé par FauxServicesConfig. Chaque requête a un faux token ADMIN + AGRICULTEUR (TokenDeTestConfig).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import({FauxServicesConfig.class, TokenDeTestConfig.class})
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class CropHealthApiIntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper mapper;

    // ---------- helpers ----------

    private JsonNode postJson(String url, String body) throws Exception {
        String json = mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return mapper.readTree(json);
    }

    private long creer(String url, String body) throws Exception {
        return postJson(url, body).get("id").asLong();
    }

    private long plante(String nom) throws Exception {
        return creer("/api/admin/plants", "{\"name\":\"%s\"}".formatted(nom));
    }

    private long symptome(String nom) throws Exception {
        return creer("/api/admin/symptoms", "{\"name\":\"%s\"}".formatted(nom));
    }

    /** Associe un symptôme à une plante et renvoie l'id de l'association (plantSymptomId). */
    private long associer(long plantId, long symptomId, int ordre) throws Exception {
        return creer("/api/admin/plants/" + plantId + "/symptoms",
                "{\"symptomId\":%d,\"displayOrder\":%d}".formatted(symptomId, ordre));
    }

    private long regle(long diseaseId, String matchType, int priority, double min) throws Exception {
        return creer("/api/admin/diseases/" + diseaseId + "/rules", """
                {"name":"Règle %s","matchType":"%s","priority":%d,"minMatchPercentage":%s}
                """.formatted(matchType, matchType, priority, min));
    }

    private void condition(long ruleId, long plantSymptomId, int weight) throws Exception {
        postJson("/api/admin/rules/" + ruleId + "/conditions",
                "{\"plantSymptomId\":%d,\"weight\":%d}".formatted(plantSymptomId, weight));
    }

    /**
     * Catalogue de test :
     * - Tomate : duvet, taches, jaunissement, flétrissement ; Pomme de terre : duvet, taches
     * - Mildiou (Bouillie bordelaise) : règle ANY >= 50 sur la tomate (duvet 3, taches 2, jaunissement 1)
     * - Alternariose (Rotation) : règle ALL sur la tomate (taches 2, jaunissement 1), priorité 2
     * - Gale : règle ANY sur la POMME DE TERRE seulement (duvet 1) -> ne doit jamais sortir pour la tomate
     */
    private record Catalogue(long tomate, long pdt, long duvet, long taches, long jaunissement, long fletrissement,
                             long psDuvet, long psTaches, long psJaunissement, long psFletrissement, long psPdtDuvet,
                             long bouillie, long mildiou, long alternariose, long gale, long regleMildiou) {
    }

    private Catalogue catalogue() throws Exception {
        long tomate = plante("Tomate");
        long pdt = plante("Pomme de terre");
        long duvet = symptome("Duvet blanc");
        long taches = symptome("Taches brunes");
        long jaunissement = symptome("Jaunissement");
        long fletrissement = symptome("Flétrissement");
        long psDuvet = associer(tomate, duvet, 1);
        long psTaches = associer(tomate, taches, 2);
        long psJaunissement = associer(tomate, jaunissement, 3);
        long psFletrissement = associer(tomate, fletrissement, 4);
        long psPdtDuvet = associer(pdt, duvet, 1);
        associer(pdt, taches, 2);

        long bouillie = creer("/api/admin/treatments",
                "{\"name\":\"Bouillie bordelaise\",\"treatmentType\":\"CHEMICAL\",\"dosage\":\"20 g/L\"}");
        long rotation = creer("/api/admin/treatments",
                "{\"name\":\"Rotation des cultures\",\"treatmentType\":\"CULTURAL\"}");
        long mildiou = creer("/api/admin/diseases",
                "{\"name\":\"Mildiou\",\"prevention\":\"Aérer les cultures.\",\"treatmentIds\":[%d]}".formatted(bouillie));
        long alternariose = creer("/api/admin/diseases",
                "{\"name\":\"Alternariose\",\"treatmentIds\":[%d]}".formatted(rotation));
        long gale = creer("/api/admin/diseases", "{\"name\":\"Gale\"}");

        long regleMildiou = regle(mildiou, "ANY", 1, 50);
        condition(regleMildiou, psDuvet, 3);
        condition(regleMildiou, psTaches, 2);
        condition(regleMildiou, psJaunissement, 1);

        long regleAlternariose = regle(alternariose, "ALL", 2, 0);
        condition(regleAlternariose, psTaches, 2);
        condition(regleAlternariose, psJaunissement, 1);

        long regleGale = regle(gale, "ANY", 1, 0);
        condition(regleGale, psPdtDuvet, 1);

        return new Catalogue(tomate, pdt, duvet, taches, jaunissement, fletrissement, psDuvet, psTaches,
                psJaunissement, psFletrissement, psPdtDuvet, bouillie, mildiou, alternariose, gale, regleMildiou);
    }

    /** Crée un diagnostic pour la plante, coche les symptômes et renvoie son id (sans l'exécuter). */
    private long diagnostic(long plantId, long... symptomIds) throws Exception {
        long id = postJson("/api/diagnoses",
                "{\"userId\":1,\"farmId\":1,\"plantId\":%d}".formatted(plantId)).get("id").asLong();
        for (long symptomId : symptomIds) {
            postJson("/api/diagnoses/" + id + "/answers", "{\"symptomId\":%d}".formatted(symptomId));
        }
        return id;
    }

    @Test
    void swagger_estDisponible() throws Exception {
        mvc.perform(get("/v3/api-docs")).andExpect(status().isOk());
    }

    // ---------- plantes ----------

    @Test
    void creerPlante_nomEnDouble_renvoie409() throws Exception {
        plante("Tomate");
        mvc.perform(post("/api/admin/plants").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"  tomate \"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.title", is("Conflit")));
    }

    @Test
    void creerPlante_sansNom_renvoie400AvecLeChamp() throws Exception {
        mvc.perform(post("/api/admin/plants").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").exists());
    }

    @Test
    void consulterPlante_inconnue_renvoie404() throws Exception {
        mvc.perform(get("/api/admin/plants/999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.title", is("Ressource introuvable")));
    }

    @Test
    void supprimerPlante_estUneSuppressionLogique() throws Exception {
        long tomate = plante("Tomate");
        mvc.perform(delete("/api/admin/plants/" + tomate)).andExpect(status().isNoContent());

        mvc.perform(get("/api/admin/plants/" + tomate))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active", is(false)));
        mvc.perform(get("/api/plants")).andExpect(jsonPath("$", hasSize(0)));
        mvc.perform(get("/api/plants/" + tomate + "/symptoms")).andExpect(status().isNotFound());
    }

    @Test
    void supprimerTraitement_ilNEstPlusRecommande() throws Exception {
        Catalogue c = catalogue();
        mvc.perform(delete("/api/admin/treatments/" + c.bouillie())).andExpect(status().isNoContent());

        long id = diagnostic(c.tomate(), c.duvet(), c.taches());
        mvc.perform(post("/api/diagnoses/" + id + "/run"))
                .andExpect(jsonPath("$.results[0].diseaseName", is("Mildiou")))
                .andExpect(jsonPath("$.results[0].treatments", hasSize(0)));
    }

    // ---------- symptômes des plantes ----------

    @Test
    void questionnaire_renvoieLesSymptomesActifsDansLOrdre() throws Exception {
        Catalogue c = catalogue();
        mvc.perform(get("/api/plants/" + c.tomate() + "/symptoms"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(4)))
                .andExpect(jsonPath("$[0].symptomName", is("Duvet blanc")));
    }

    @Test
    void associerDeuxFoisLeMemeSymptome_renvoie409() throws Exception {
        Catalogue c = catalogue();
        mvc.perform(post("/api/admin/plants/" + c.tomate() + "/symptoms")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"symptomId\":" + c.duvet() + "}"))
                .andExpect(status().isConflict());
    }

    @Test
    void retirerPuisReassocierUnSymptome() throws Exception {
        Catalogue c = catalogue();
        mvc.perform(delete("/api/admin/plants/" + c.tomate() + "/symptoms?symptomId=" + c.fletrissement()))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/plants/" + c.tomate() + "/symptoms")).andExpect(jsonPath("$", hasSize(3)));

        // même association réactivée (le couple plante-symptôme est unique)
        long ps = associer(c.tomate(), c.fletrissement(), 9);
        org.assertj.core.api.Assertions.assertThat(ps).isEqualTo(c.psFletrissement());
        mvc.perform(get("/api/plants/" + c.tomate() + "/symptoms")).andExpect(jsonPath("$", hasSize(4)));
    }

    @Test
    void retirerUnSymptomeNonAssocie_renvoie404() throws Exception {
        Catalogue c = catalogue();
        mvc.perform(delete("/api/admin/plants/" + c.pdt() + "/symptoms?symptomId=" + c.fletrissement()))
                .andExpect(status().isNotFound());
    }

    // ---------- règles et conditions ----------

    @Test
    void regle_listeEtPlanteDeduiteDesConditions() throws Exception {
        Catalogue c = catalogue();
        mvc.perform(get("/api/admin/diseases/" + c.mildiou() + "/rules"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].plantName", is("Tomate")))
                .andExpect(jsonPath("$[0].conditions", hasSize(3)));
    }

    @Test
    void condition_dUneAutrePlante_renvoie400() throws Exception {
        Catalogue c = catalogue();
        mvc.perform(post("/api/admin/rules/" + c.regleMildiou() + "/conditions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"plantSymptomId\":%d,\"weight\":1}".formatted(c.psPdtDuvet())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title", is("Règle métier non respectée")));
    }

    @Test
    void condition_enDouble_renvoie409() throws Exception {
        Catalogue c = catalogue();
        mvc.perform(post("/api/admin/rules/" + c.regleMildiou() + "/conditions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"plantSymptomId\":%d,\"weight\":1}".formatted(c.psDuvet())))
                .andExpect(status().isConflict());
    }

    @Test
    void condition_poidsNul_renvoie400() throws Exception {
        Catalogue c = catalogue();
        mvc.perform(post("/api/admin/rules/" + c.regleMildiou() + "/conditions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"plantSymptomId\":%d,\"weight\":0}".formatted(c.psFletrissement())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.weight").exists());
    }

    @Test
    void retirerUneCondition() throws Exception {
        Catalogue c = catalogue();
        mvc.perform(delete("/api/admin/rules/" + c.regleMildiou() + "/conditions?plantSymptomId=" + c.psJaunissement())
                        )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.conditions", hasSize(2)));
    }

    @Test
    void regle_dUneAutreMaladie_renvoie404() throws Exception {
        Catalogue c = catalogue();
        mvc.perform(get("/api/admin/diseases/" + c.alternariose() + "/rules/" + c.regleMildiou()))
                .andExpect(status().isNotFound());
    }

    // ---------- diagnostic ----------

    @Test
    void diagnostic_parcoursComplet() throws Exception {
        Catalogue c = catalogue();
        JsonNode created = postJson("/api/diagnoses",
                "{\"userId\":1,\"farmId\":3,\"plantId\":%d,\"notes\":\"serre\"}".formatted(c.tomate()));
        long id = created.get("id").asLong();
        org.assertj.core.api.Assertions.assertThat(created.get("status").asText()).isEqualTo("IN_PROGRESS");

        postJson("/api/diagnoses/" + id + "/answers", "{\"symptomId\":%d}".formatted(c.duvet()));
        postJson("/api/diagnoses/" + id + "/answers", "{\"symptomId\":%d}".formatted(c.taches()));
        postJson("/api/diagnoses/" + id + "/answers", "{\"symptomId\":%d}".formatted(c.fletrissement()));
        mvc.perform(delete("/api/diagnoses/" + id + "/answers/" + c.fletrissement()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.observedSymptomIds", hasSize(2)));

        mvc.perform(post("/api/diagnoses/" + id + "/run"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("COMPLETED")))
                .andExpect(jsonPath("$.diagnosedAt").exists())
                .andExpect(jsonPath("$.plantName", is("Tomate")))
                .andExpect(jsonPath("$.results", hasSize(1)))
                .andExpect(jsonPath("$.results[0].diseaseName", is("Mildiou")))
                .andExpect(jsonPath("$.results[0].matchPercentage", is(83.33)))   // (3 + 2) / 6
                .andExpect(jsonPath("$.results[0].matchedCount", is(2)))
                .andExpect(jsonPath("$.results[0].totalCount", is(3)))
                .andExpect(jsonPath("$.results[0].explanation", containsString("Mildiou")))
                .andExpect(jsonPath("$.results[0].recommendation", containsString("Bouillie bordelaise")))
                .andExpect(jsonPath("$.results[0].treatments[0].name", is("Bouillie bordelaise")))
                .andExpect(jsonPath("$.results[0].confirmed", is(false)));

        mvc.perform(get("/api/diagnoses/history").param("userId", "1"))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].results", hasSize(1)));
    }

    @Test
    void diagnostic_neUtiliseJamaisLesReglesDUneAutrePlante() throws Exception {
        Catalogue c = catalogue();
        // "Duvet blanc" existe pour la tomate ET la pomme de terre ; la Gale n'a une règle que pour la pomme de terre.
        long tomate = diagnostic(c.tomate(), c.duvet());
        mvc.perform(post("/api/diagnoses/" + tomate + "/run"))
                .andExpect(jsonPath("$.results[*].diseaseName", not(hasItem("Gale"))))
                .andExpect(jsonPath("$.results[*].diseaseName", contains("Mildiou")));

        long pdt = diagnostic(c.pdt(), c.duvet());
        mvc.perform(post("/api/diagnoses/" + pdt + "/run"))
                .andExpect(jsonPath("$.results[*].diseaseName", contains("Gale")));
    }

    @Test
    void diagnostic_trieParPourcentageDecroissant() throws Exception {
        Catalogue c = catalogue();
        // Alternariose (ALL) = 100 % ; Mildiou (ANY) = (2 + 1) / 6 = 50 %
        long id = diagnostic(c.tomate(), c.taches(), c.jaunissement());
        mvc.perform(post("/api/diagnoses/" + id + "/run"))
                .andExpect(jsonPath("$.results[*].diseaseName", contains("Alternariose", "Mildiou")))
                .andExpect(jsonPath("$.results[0].matchPercentage", is(100.0)))
                .andExpect(jsonPath("$.results[1].matchPercentage", is(50.0)));
    }

    @Test
    void diagnostic_aPourcentageEgal_laPrioriteDecide() throws Exception {
        Catalogue c = catalogue();
        long fusariose = creer("/api/admin/diseases", "{\"name\":\"Fusariose\"}");
        long regle = regle(fusariose, "ALL", 0, 0); // priorité 0 < priorité 2 de l'Alternariose
        condition(regle, c.psTaches(), 1);

        long id = diagnostic(c.tomate(), c.taches(), c.jaunissement());
        mvc.perform(post("/api/diagnoses/" + id + "/run"))
                .andExpect(jsonPath("$.results[*].diseaseName", contains("Fusariose", "Alternariose", "Mildiou")));
    }

    @Test
    void diagnostic_plusieursReglesDUneMaladie_gardeLaMeilleure() throws Exception {
        Catalogue c = catalogue();
        long autre = regle(c.mildiou(), "ALL", 5, 0);
        condition(autre, c.psDuvet(), 1);

        long id = diagnostic(c.tomate(), c.duvet(), c.taches());
        mvc.perform(post("/api/diagnoses/" + id + "/run"))
                .andExpect(jsonPath("$.results", hasSize(1)))
                .andExpect(jsonPath("$.results[0].diseaseName", is("Mildiou")))
                .andExpect(jsonPath("$.results[0].matchPercentage", is(100.0)));
    }

    @Test
    void diagnostic_ignoreLesReglesEtMaladiesDesactivees() throws Exception {
        Catalogue c = catalogue();
        mvc.perform(delete("/api/admin/diseases/" + c.mildiou())).andExpect(status().isNoContent());

        long id = diagnostic(c.tomate(), c.duvet(), c.taches());
        mvc.perform(post("/api/diagnoses/" + id + "/run"))
                .andExpect(jsonPath("$.results", hasSize(0)));
    }

    @Test
    void reponse_horsQuestionnaire_renvoie400_etEnDouble_renvoie409() throws Exception {
        Catalogue c = catalogue();
        long autre = symptome("Pustules orange");
        long id = diagnostic(c.tomate(), c.duvet());

        mvc.perform(post("/api/diagnoses/" + id + "/answers").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"symptomId\":%d}".formatted(autre)))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/diagnoses/" + id + "/answers").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"symptomId\":%d}".formatted(c.duvet())))
                .andExpect(status().isConflict());
    }

    @Test
    void run_sansReponse_renvoie400() throws Exception {
        Catalogue c = catalogue();
        long id = diagnostic(c.tomate());
        mvc.perform(post("/api/diagnoses/" + id + "/run")).andExpect(status().isBadRequest());
    }

    @Test
    void diagnosticTermine_neSeModifiePlus() throws Exception {
        Catalogue c = catalogue();
        long id = diagnostic(c.tomate(), c.duvet());
        mvc.perform(post("/api/diagnoses/" + id + "/run")).andExpect(status().isOk());

        mvc.perform(post("/api/diagnoses/" + id + "/run")).andExpect(status().isConflict());
        mvc.perform(post("/api/diagnoses/" + id + "/answers").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"symptomId\":%d}".formatted(c.taches())))
                .andExpect(status().isConflict());
        mvc.perform(delete("/api/diagnoses/" + id + "/answers/" + c.duvet()))
                .andExpect(status().isConflict());
    }

    @Test
    void diagnostic_plantInconnue_renvoie404() throws Exception {
        mvc.perform(post("/api/diagnoses").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"userId\":1,\"farmId\":1,\"plantId\":999}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void diagnostic_sansAgriculteur_renvoie400() throws Exception {
        mvc.perform(post("/api/diagnoses").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"farmId\":1,\"plantId\":1}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void historique_dUnAutreAgriculteur_estVide() throws Exception {
        Catalogue c = catalogue();
        diagnostic(c.tomate(), c.duvet()); // créé par l'agriculteur 1
        mvc.perform(get("/api/diagnoses/history").param("userId", "2"))
                .andExpect(jsonPath("$", hasSize(0)));
    }
}
