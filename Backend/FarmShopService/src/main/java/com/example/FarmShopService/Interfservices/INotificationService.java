package com.example.FarmShopService.Interfservices;

import com.example.FarmShopService.dto.NotificationResponse;
import com.example.FarmShopService.enumeration.TypeNotification;

import java.util.List;

public interface INotificationService {

    NotificationResponse creerNotification(
            Long destinataireId,
            Long commandeId,
            String titre,
            String message,
            TypeNotification type
    );

    List<NotificationResponse> getNotifications(
            Long destinataireId
    );

    List<NotificationResponse> getNotificationsNonLues(
            Long destinataireId
    );

    long countNonLues(Long destinataireId);

    NotificationResponse marquerCommeLue(
            Long id,
            Long destinataireId
    );

    void marquerToutesCommeLues(
            Long destinataireId
    );
    void supprimerNotificationCommande(
            Long commandeId,
            Long destinataireId,
            TypeNotification type
    );

}