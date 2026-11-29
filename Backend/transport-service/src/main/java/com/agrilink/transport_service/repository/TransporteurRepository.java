
package com.agrilink.transport_service.repository;

import com.agrilink.transport_service.model.Transporteur;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface TransporteurRepository
        extends MongoRepository<Transporteur, String> {

    boolean existsByIdUtilisateur(Long idUtilisateur);
}
