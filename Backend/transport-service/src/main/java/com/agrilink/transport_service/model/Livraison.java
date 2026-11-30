
package com.agrilink.transport_service.model;

import com.agrilink.transport_service.enums.StatutLivraison;
import com.agrilink.transport_service.exception.BadRequestException;
import com.agrilink.transport_service.exception.ConflictException;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;
import org.springframework.data.mongodb.core.mapping.FieldType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "livraisons")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Livraison {

    @Id
    private String id;

    @Indexed(unique = true)
    private Long idCommande;
    private Long idVendeur;

    private Long idLot;
    private Long idClient;

    private double quantiteKg;

    private LocalDate datePrevue;

    private String codeConfirmation;

    private StatutLivraison statut;

    @Field(targetType = FieldType.DECIMAL128)
    private BigDecimal coutEstime;

    private LocalDateTime dateCreation;

    private Itineraire itineraire;

    @Builder.Default
    private List<EvenementSuivi> evenements = new ArrayList<>();

    @Builder.Default
    private int tentativesConfirmation = 0;

    public void changerStatut(StatutLivraison nouveauStatut) {

        if (statut == null || nouveauStatut == null) {
            throw new BadRequestException(
                    "Le statut actuel et le nouveau statut sont obligatoires"
            );
        }

        if (!statut.peutPasserA(nouveauStatut)) {
            throw new ConflictException(
                    "Transition interdite : " + statut + " -> " + nouveauStatut
            );
        }

        this.statut = nouveauStatut;
    }

    public void confirmerReception(String code) {

        if (statut != StatutLivraison.EN_COURS) {
            throw new ConflictException(
                    "La réception ne peut être confirmée que pour une livraison EN_COURS"
            );
        }

        if (codeConfirmation == null || code == null
                || !codeConfirmation.equals(code)) {
            throw new BadRequestException("Code de confirmation invalide");
        }

        this.statut = StatutLivraison.LIVREE;
    }
}
