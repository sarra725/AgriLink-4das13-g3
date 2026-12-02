package com.agrilink.transport_service.model;

import com.agrilink.transport_service.enums.StatutValidation;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.List;

@Document(collection = "transporteurs")
@Getter
@Setter
@NoArgsConstructor
@SuperBuilder
public class Transporteur extends User {

    @Indexed(unique = true)
    private Long idUtilisateur;

    private List<String> zonesCouverture;

    private boolean disponible;

    private StatutValidation statutValidation;

    /** Un transporteur ne reçoit des livraisons que s'il est validé et disponible. */
    public boolean peutRecevoirDesLivraisons() {
        return statutValidation == StatutValidation.VALIDE && disponible;
    }
}