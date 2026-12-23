package com.example.FarmShopService.repositories;

import com.example.FarmShopService.entities.Notification;

import com.example.FarmShopService.enumeration.TypeNotification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification>
    findByDestinataireIdOrderByDateCreationDesc(
            Long destinataireId
    );

    List<Notification>
    findByDestinataireIdAndLueFalseOrderByDateCreationDesc(
            Long destinataireId
    );

    long countByDestinataireIdAndLueFalse(
            Long destinataireId
    );

    Optional<Notification> findByIdAndDestinataireId(
            Long id,
            Long destinataireId
    );
    void deleteByCommandeIdAndDestinataireIdAndType(
            Long commandeId,
            Long destinataireId,
            TypeNotification type
    );

}