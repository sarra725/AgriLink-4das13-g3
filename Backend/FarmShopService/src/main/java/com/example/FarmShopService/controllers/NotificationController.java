package com.example.FarmShopService.controllers;

import com.example.FarmShopService.Interfservices.INotificationService;
import com.example.FarmShopService.dto.NotificationResponse;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:4200")
@PreAuthorize("denyAll()")
public class NotificationController {

    private final INotificationService notificationService;


    // =====================================================
    // 1. CONSULTER TOUTES SES NOTIFICATIONS
    // CLIENT OU AGRICULTEUR CONCERNE UNIQUEMENT
    // =====================================================

    @GetMapping("/utilisateur/{userId}")
    @PreAuthorize("@shopAccess.self(#p0)")
    public ResponseEntity<List<NotificationResponse>>
    getNotifications(

            @PathVariable Long userId

    ) {

        return ResponseEntity.ok(

                notificationService.getNotifications(userId)

        );

    }


    // =====================================================
    // 2. CONSULTER SES NOTIFICATIONS NON LUES
    // CLIENT OU AGRICULTEUR CONCERNE UNIQUEMENT
    // =====================================================

    @GetMapping("/utilisateur/{userId}/non-lues")
    @PreAuthorize("@shopAccess.self(#p0)")
    public ResponseEntity<List<NotificationResponse>>
    getNotificationsNonLues(

            @PathVariable Long userId

    ) {

        return ResponseEntity.ok(

                notificationService.getNotificationsNonLues(

                        userId

                )

        );

    }


    // =====================================================
    // 3. COMPTER SES NOTIFICATIONS NON LUES
    // CLIENT OU AGRICULTEUR CONCERNE UNIQUEMENT
    // =====================================================

    @GetMapping("/utilisateur/{userId}/count")
    @PreAuthorize("@shopAccess.self(#p0)")
    public ResponseEntity<Long> countNonLues(

            @PathVariable Long userId

    ) {

        return ResponseEntity.ok(

                notificationService.countNonLues(userId)

        );

    }


    // =====================================================
    // 4. MARQUER UNE NOTIFICATION COMME LUE
    // DESTINATAIRE DE LA NOTIFICATION UNIQUEMENT
    // =====================================================

    @PatchMapping("/{id}/lire")
    @PreAuthorize("@shopAccess.self(#p1)")
    public ResponseEntity<NotificationResponse> marquerCommeLue(

            @PathVariable Long id,

            @RequestParam Long userId

    ) {

        return ResponseEntity.ok(

                notificationService.marquerCommeLue(

                        id,

                        userId

                )

        );

    }


    // =====================================================
    // 5. MARQUER TOUTES SES NOTIFICATIONS COMME LUES
    // CLIENT OU AGRICULTEUR CONCERNE UNIQUEMENT
    // =====================================================

    @PatchMapping("/utilisateur/{userId}/lire-toutes")
    @PreAuthorize("@shopAccess.self(#p0)")
    public ResponseEntity<Void> marquerToutesCommeLues(

            @PathVariable Long userId

    ) {

        notificationService.marquerToutesCommeLues(userId);

        return ResponseEntity.noContent().build();

    }

}