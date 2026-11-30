package com.agrilink.transport_service.config;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
@ConfigurationProperties(prefix = "transport.tarif")
public class TarifProperties {

    // Prix de base de la livraison
    private BigDecimal base = new BigDecimal("5.000");

    // Prix supplémentaire par kilomètre
    private BigDecimal parKm = new BigDecimal("0.500");

    // Prix supplémentaire par kilogramme
    private BigDecimal parKg = new BigDecimal("0.100");

    // Vitesse moyenne du transport en km/h
    private double vitesseMoyenneKmh = 50.0;

    // Facteur approximatif pour tenir compte du trajet routier
    private double facteurRoute = 1.3;

    public TarifProperties() {
    }

    public BigDecimal getBase() {
        return base;
    }

    public void setBase(BigDecimal base) {
        this.base = base;
    }

    public BigDecimal getParKm() {
        return parKm;
    }

    public void setParKm(BigDecimal parKm) {
        this.parKm = parKm;
    }

    public BigDecimal getParKg() {
        return parKg;
    }

    public void setParKg(BigDecimal parKg) {
        this.parKg = parKg;
    }

    public double getVitesseMoyenneKmh() {
        return vitesseMoyenneKmh;
    }

    public void setVitesseMoyenneKmh(double vitesseMoyenneKmh) {
        this.vitesseMoyenneKmh = vitesseMoyenneKmh;
    }

    public double getFacteurRoute() {
        return facteurRoute;
    }

    public void setFacteurRoute(double facteurRoute) {
        this.facteurRoute = facteurRoute;
    }
}
