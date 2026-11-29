
package com.agrilink.transport_service.service;

import com.agrilink.transport_service.config.TarifProperties;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.Normalizer;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

@Service
public class EstimationService {

    private static final double DISTANCE_MINIMALE_KM = 5.0;

    /**
     * Coordonnées approximatives des chefs-lieux tunisiens
     * (latitude, longitude).
     */
    private static final Map<String, double[]> VILLES =
            new LinkedHashMap<>();

    static {
        ville("tunis", 36.81, 10.18);
        ville("ariana", 36.87, 10.19);
        ville("ben arous", 36.75, 10.23);
        ville("manouba", 36.81, 10.10);
        ville("nabeul", 36.45, 10.74);
        ville("zaghouan", 36.40, 10.14);
        ville("bizerte", 37.27, 9.87);
        ville("beja", 36.73, 9.18);
        ville("jendouba", 36.50, 8.78);
        ville("kef", 36.17, 8.71);
        ville("siliana", 36.08, 9.37);
        ville("sousse", 35.83, 10.64);
        ville("monastir", 35.78, 10.83);
        ville("mahdia", 35.50, 11.06);
        ville("sfax", 34.74, 10.76);
        ville("kairouan", 35.68, 10.10);
        ville("kasserine", 35.17, 8.83);
        ville("sidi bouzid", 35.04, 9.49);
        ville("gabes", 33.88, 10.10);
        ville("medenine", 33.35, 10.50);
        ville("tataouine", 32.93, 10.45);
        ville("gafsa", 34.43, 8.78);
        ville("tozeur", 33.92, 8.13);
        ville("kebili", 33.70, 8.97);
    }

    private static void ville(String nom, double lat, double lon) {
        VILLES.put(nom, new double[]{lat, lon});
    }

    private final TarifProperties tarif;

    public EstimationService(TarifProperties tarif) {
        this.tarif = tarif;
    }

    /**
     * Calcule la distance :
     * 1. Distance fournie.
     * 2. Coordonnées GPS.
     * 3. Localisation par nom de ville.
     */
    public Double distanceKm(
            Double distanceFournie,
            Double lat1,
            Double lon1,
            Double lat2,
            Double lon2,
            String origine,
            String destination) {

        if (distanceFournie != null) {
            if (distanceFournie < 0) {
                throw new IllegalArgumentException(
                        "La distance ne peut pas être négative"
                );
            }
            return arrondir(distanceFournie);
        }

        if (lat1 != null && lon1 != null
                && lat2 != null && lon2 != null) {

            return route(lat1, lon1, lat2, lon2);
        }

        double[] a = localiser(origine);
        double[] b = localiser(destination);

        if (a == null || b == null) {
            return null;
        }

        return route(a[0], a[1], b[0], b[1]);
    }

    /**
     * Estimation de la durée en minutes.
     */
    public Integer dureeMinutes(Double distanceKm) {

        if (distanceKm == null) {
            return null;
        }

        double vitesse = tarif.getVitesseMoyenneKmh();

        if (vitesse <= 0) {
            throw new IllegalStateException(
                    "La vitesse moyenne doit être supérieure à zéro"
            );
        }

        return (int) Math.ceil(
                distanceKm / vitesse * 60
        );
    }

    /**
     * Calcul du coût estimé de livraison.
     */
    public BigDecimal cout(Double distanceKm, double quantiteKg) {

        if (distanceKm == null) {
            return null;
        }

        if (quantiteKg < 0) {
            throw new IllegalArgumentException(
                    "La quantité ne peut pas être négative"
            );
        }

        return tarif.getBase()
                .add(
                        tarif.getParKm().multiply(
                                BigDecimal.valueOf(distanceKm)
                        )
                )
                .add(
                        tarif.getParKg().multiply(
                                BigDecimal.valueOf(quantiteKg)
                        )
                )
                .setScale(3, RoundingMode.HALF_UP);
    }

    /**
     * Calcul de la distance à vol d'oiseau
     * avec la formule de Haversine.
     */
    private double route(
            double lat1,
            double lon1,
            double lat2,
            double lon2) {

        if (lat1 < -90 || lat1 > 90
                || lat2 < -90 || lat2 > 90
                || lon1 < -180 || lon1 > 180
                || lon2 < -180 || lon2 > 180) {

            throw new IllegalArgumentException(
                    "Coordonnées GPS invalides"
            );
        }

        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);

        double h = Math.pow(Math.sin(dLat / 2), 2)
                + Math.cos(Math.toRadians(lat1))
                * Math.cos(Math.toRadians(lat2))
                * Math.pow(Math.sin(dLon / 2), 2);

        double volDOiseau = 2 * 6371
                * Math.asin(Math.sqrt(Math.min(1.0, h)));

        double distance = Math.max(
                DISTANCE_MINIMALE_KM,
                volDOiseau * tarif.getFacteurRoute()
        );

        return arrondir(distance);
    }

    /**
     * Recherche d'une ville dans une adresse.
     * La dernière ville mentionnée est retenue.
     */
    private double[] localiser(String adresse) {

        if (adresse == null || adresse.isBlank()) {
            return null;
        }

        String texte = Normalizer.normalize(
                        adresse,
                        Normalizer.Form.NFD
                )
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT);

        double[] resultat = null;
        int position = -1;

        for (Map.Entry<String, double[]> v : VILLES.entrySet()) {

            Pattern pattern = Pattern.compile(
                    "\\b" + Pattern.quote(v.getKey()) + "\\b"
            );

            var matcher = pattern.matcher(texte);

            while (matcher.find()) {

                if (matcher.start() > position) {
                    position = matcher.start();
                    resultat = v.getValue();
                }
            }
        }

        return resultat;
    }

    /**
     * Arrondir à un chiffre après la virgule.
     */
    private static double arrondir(double valeur) {
        return Math.round(valeur * 10) / 10.0;
    }
}
