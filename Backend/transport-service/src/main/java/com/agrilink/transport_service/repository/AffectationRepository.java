
package com.agrilink.transport_service.repository;

import com.agrilink.transport_service.model.AffectationLivraison;

import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface AffectationRepository
        extends MongoRepository<AffectationLivraison, String> {

    List<AffectationLivraison>
    findByIdVehiculeAndActifTrue(String idVehicule);

    Optional<AffectationLivraison>
    findByIdLivraisonAndActifTrue(String idLivraison);

    List<AffectationLivraison>
    findByIdLivraison(String idLivraison);

    List<AffectationLivraison>
    findByIdVehicule(String idVehicule);
}
