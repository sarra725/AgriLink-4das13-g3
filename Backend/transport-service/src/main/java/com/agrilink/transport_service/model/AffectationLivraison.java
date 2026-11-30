
package com.agrilink.transport_service.model;

import com.agrilink.transport_service.enums.ModeAffectation;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Document(collection = "affectations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AffectationLivraison {

    @Id
    private String id;

    @Indexed
    private String idLivraison;

    @Indexed
    private String idVehicule;
    private LocalDate datePrevue;

    private LocalDateTime dateAffectation;

    private ModeAffectation modeAffectation;

    private boolean actif;
}
