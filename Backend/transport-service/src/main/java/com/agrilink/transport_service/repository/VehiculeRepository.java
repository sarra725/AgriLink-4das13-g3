package com.agrilink.transport_service.repository;

import com.agrilink.transport_service.enums.StatutVehicule;
import com.agrilink.transport_service.model.Vehicule;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface VehiculeRepository extends MongoRepository<Vehicule, String> {
    boolean existsByNumeroImmatriculation(String numeroImmatriculation);
    List<Vehicule> findByTransporteurId(String transporteurId);
    List<Vehicule> findByStatut(StatutVehicule statut);
}