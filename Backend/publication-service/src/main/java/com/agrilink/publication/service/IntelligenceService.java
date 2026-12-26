package com.agrilink.publication.service;

import com.agrilink.publication.entity.Post;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class IntelligenceService {

    private static final Map<String, List<String>> CATEGORY_KEYWORDS = Map.of(
            "Agriculture biologique", List.of("bio", "biologique", "compost", "naturel", "permaculture", "engrais vert"),
            "Irrigation", List.of("eau", "irrigation", "goutte", "arrosage", "pompe", "sécheresse", "humidité"),
            "Élevage", List.of("élevage", "vache", "mouton", "poule", "lait", "bétail", "ruche", "abeille"),
            "Maladies des plantes", List.of("maladie", "mildiou", "parasite", "puceron", "champignon", "feuille", "traitement"),
            "Matériel agricole", List.of("tracteur", "outil", "machine", "serre", "capteur", "drone", "équipement"),
            "Conseils et astuces", List.of("conseil", "astuce", "méthode", "technique", "recommandation"),
            "Questions et réponses", List.of("question", "comment", "pourquoi", "aide", "besoin", "?"),
            "Expériences agricoles", List.of("expérience", "retour", "essai", "résultat", "saison"),
            "Environnement", List.of("climat", "sol", "écologie", "carbone", "biodiversité", "recyclage"),
            "Récoltes", List.of("récolte", "rendement", "moisson", "fruits", "légumes", "tomate", "olivier", "blé")
    );

    private static final Set<String> POSITIVE_WORDS = Set.of(
            "merci", "bravo", "excellent", "super", "utile", "génial", "parfait", "efficace", "top", "intéressant"
    );
    private static final Set<String> NEGATIVE_WORDS = Set.of(
            "nul", "mauvais", "horrible", "arnaque", "inutile", "déçu", "problème", "pire", "catastrophe"
    );
    private static final Set<String> TOXIC_WORDS = Set.of(
            "spam", "arnaque", "insulte", "haine"
    );

    public String classifyCategory(String text) {
        if (text == null || text.isBlank()) return "Conseils et astuces";
        String lower = text.toLowerCase(Locale.ROOT);
        String bestCategory = "Conseils et astuces";
        int bestScore = 0;
        for (var entry : CATEGORY_KEYWORDS.entrySet()) {
            int score = 0;
            for (String kw : entry.getValue()) {
                if (lower.contains(kw)) score++;
            }
            if (score > bestScore) {
                bestScore = score;
                bestCategory = entry.getKey();
            }
        }
        return bestCategory;
    }

    public List<String> suggestHashtags(String text) {
        if (text == null || text.isBlank()) return List.of("#AgriLink", "#Agriculture");
        String lower = text.toLowerCase(Locale.ROOT);
        List<String> tags = new ArrayList<>();
        tags.add("#AgriLink");
        for (var entry : CATEGORY_KEYWORDS.entrySet()) {
            for (String kw : entry.getValue()) {
                if (kw.length() > 3 && lower.contains(kw) && tags.size() < 5) {
                    tags.add("#" + Character.toUpperCase(kw.charAt(0)) + kw.substring(1));
                }
            }
        }
        return tags.stream().distinct().limit(5).toList();
    }

    public String analyzeSentiment(String text) {
        if (text == null || text.isBlank()) return "NEUTRE";
        String lower = text.toLowerCase(Locale.ROOT);
        int pos = 0, neg = 0;
        for (String w : POSITIVE_WORDS) if (lower.contains(w)) pos++;
        for (String w : NEGATIVE_WORDS) if (lower.contains(w)) neg++;
        if (pos > neg) return "POSITIF";
        if (neg > pos) return "NEGATIF";
        return "NEUTRE";
    }

    public boolean isToxicOrSpam(String text) {
        if (text == null) return false;
        String lower = text.toLowerCase(Locale.ROOT);
        return TOXIC_WORDS.stream().anyMatch(lower::contains);
    }

    public List<Post> findSimilarPosts(Post target, List<Post> candidates, int limit) {
        Map<String, Double> targetVec = termFrequency(target.getTitre() + " " + target.getContenu());
        return candidates.stream()
                .filter(p -> !p.getId().equals(target.getId()) && !p.isBrouillon())
                .sorted((a, b) -> Double.compare(
                        cosineSimilarity(targetVec, termFrequency(b.getTitre() + " " + b.getContenu())),
                        cosineSimilarity(targetVec, termFrequency(a.getTitre() + " " + a.getContenu()))
                ))
                .limit(limit)
                .toList();
    }

    private Map<String, Double> termFrequency(String text) {
        if (text == null) return Map.of();
        String[] tokens = text.toLowerCase(Locale.ROOT).split("[^\\p{L}0-9]+");
        Map<String, Double> freq = new HashMap<>();
        for (String t : tokens) {
            if (t.length() > 2) freq.merge(t, 1.0, Double::sum);
        }
        return freq;
    }

    private double cosineSimilarity(Map<String, Double> a, Map<String, Double> b) {
        if (a.isEmpty() || b.isEmpty()) return 0.0;
        double dot = 0.0, normA = 0.0, normB = 0.0;
        for (var e : a.entrySet()) {
            normA += e.getValue() * e.getValue();
            dot += e.getValue() * b.getOrDefault(e.getKey(), 0.0);
        }
        for (double v : b.values()) normB += v * v;
        if (normA == 0 || normB == 0) return 0.0;
        return dot / (Math.sqrt(normA) * Math.sqrt(normB));
    }
}
