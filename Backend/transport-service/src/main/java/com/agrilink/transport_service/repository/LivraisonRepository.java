
package com.agrilink.transport_service.repository;

import com.agrilink.transport_service.model.Livraison;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface LivraisonRepository
        extends MongoRepository<Livraison, String> {

    boolean existsByIdCommande(Long idCommande);

    Optional<Livraison> findByIdCommande(Long idCommande);
}
