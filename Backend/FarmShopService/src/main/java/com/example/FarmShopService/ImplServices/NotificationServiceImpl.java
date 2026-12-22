
package com.example.FarmShopService.ImplServices;

import com.example.FarmShopService.Interfservices.INotificationService;
import com.example.FarmShopService.dto.NotificationResponse;
import com.example.FarmShopService.entities.Notification;
import com.example.FarmShopService.entities.User;
import com.example.FarmShopService.enumeration.TypeNotification;
import com.example.FarmShopService.repositories.NotificationRepository;
import com.example.FarmShopService.repositories.UserRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class NotificationServiceImpl
        implements INotificationService {

    private final NotificationRepository notificationRepository;

    private final UserRepository userRepository;


    // ==================== CREATE ====================

    @Override
    public NotificationResponse creerNotification(
            Long destinataireId,
            Long commandeId,
            String titre,
            String message,
            TypeNotification type) {

        User destinataire = trouverUtilisateur(destinataireId);

        Notification notification = new Notification();

        notification.setDestinataire(destinataire);
        notification.setCommandeId(commandeId);
        notification.setTitre(titre);
        notification.setMessage(message);
        notification.setType(type);
        notification.setLue(false);

        return toResponse(
                notificationRepository.save(notification)
        );
    }


    // ==================== ALL NOTIFICATIONS ====================

    @Override
    @Transactional(readOnly = true)
    public List<NotificationResponse> getNotifications(
            Long destinataireId) {

        trouverUtilisateur(destinataireId);

        return notificationRepository
                .findByDestinataireIdOrderByDateCreationDesc(
                        destinataireId
                )
                .stream()
                .map(this::toResponse)
                .toList();
    }


    // ==================== UNREAD ====================

    @Override
    @Transactional(readOnly = true)
    public List<NotificationResponse> getNotificationsNonLues(
            Long destinataireId) {

        trouverUtilisateur(destinataireId);

        return notificationRepository
                .findByDestinataireIdAndLueFalseOrderByDateCreationDesc(
                        destinataireId
                )
                .stream()
                .map(this::toResponse)
                .toList();
    }


    // ==================== COUNT ====================

    @Override
    @Transactional(readOnly = true)
    public long countNonLues(Long destinataireId) {

        trouverUtilisateur(destinataireId);

        return notificationRepository
                .countByDestinataireIdAndLueFalse(
                        destinataireId
                );
    }


    // ==================== MARK AS READ ====================

    @Override
    public NotificationResponse marquerCommeLue(
            Long id,
            Long destinataireId) {

        Notification notification = notificationRepository
                .findByIdAndDestinataireId(
                        id,
                        destinataireId
                )
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Notification introuvable"
                        )
                );

        notification.setLue(true);

        return toResponse(
                notificationRepository.save(notification)
        );
    }


    // ==================== MARK ALL AS READ ====================

    @Override
    public void marquerToutesCommeLues(
            Long destinataireId) {

        trouverUtilisateur(destinataireId);

        List<Notification> notifications =
                notificationRepository
                        .findByDestinataireIdAndLueFalseOrderByDateCreationDesc(
                                destinataireId
                        );

        notifications.forEach(
                notification -> notification.setLue(true)
        );

        notificationRepository.saveAll(notifications);
    }


    // ==================== FIND USER ====================

    private User trouverUtilisateur(Long id) {

        return userRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Utilisateur introuvable"
                        )
                );
    }


    // ==================== DTO MAPPING ====================

    private NotificationResponse toResponse(
            Notification notification) {

        NotificationResponse response =
                new NotificationResponse();

        response.setId(notification.getId());

        response.setTitre(notification.getTitre());

        response.setMessage(notification.getMessage());

        response.setType(notification.getType());

        response.setLue(notification.isLue());

        response.setDateCreation(
                notification.getDateCreation()
        );

        response.setCommandeId(
                notification.getCommandeId()
        );

        response.setDestinataireId(
                notification.getDestinataire().getId()
        );

        response.setRoleDestinataire(
                notification.getDestinataire().getRole()
        );

        return response;
    }
    @Override
    @Transactional
    public void supprimerNotificationCommande(
            Long commandeId,
            Long destinataireId,
            TypeNotification type
    ) {

        notificationRepository
                .deleteByCommandeIdAndDestinataireIdAndType(
                        commandeId,
                        destinataireId,
                        type
                );

    }

}
