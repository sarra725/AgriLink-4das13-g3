package com.agrilink.transport_service.model;

import com.agrilink.transport_service.enums.StatutVehicule;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "vehicules")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Vehicule {

    @Id
    private String id;

    @Indexed
    private String transporteurId;

    @Indexed(unique = true)
    private String numeroImmatriculation;

    private double capaciteKg;

    @Builder.Default
    private StatutVehicule statut = StatutVehicule.DISPONIBLE;

    public boolean canCarry(double quantityKg) {
        return quantityKg > 0 && quantityKg <= capaciteKg;
    }
}