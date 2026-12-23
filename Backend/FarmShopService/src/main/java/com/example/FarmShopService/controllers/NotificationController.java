package com.example.FarmShopService.controllers;
import com.example.FarmShopService.Interfservices.INotificationService;
import com.example.FarmShopService.dto.NotificationResponse;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:4200")
public class NotificationController {

    private final INotificationService notificationService;


    // ==================== ALL NOTIFICATIONS ====================

    @GetMapping("/utilisateur/{userId}")
    public ResponseEntity<List<NotificationResponse>>
    getNotifications(@PathVariable Long userId) {

        return ResponseEntity.ok(
                notificationService.getNotifications(userId)
        );
    }


    // ==================== UNREAD ====================

    @GetMapping("/utilisateur/{userId}/non-lues")
    public ResponseEntity<List<NotificationResponse>>
    getNotificationsNonLues(@PathVariable Long userId) {

        return ResponseEntity.ok(
                notificationService.getNotificationsNonLues(userId)
        );
    }


    // ==================== COUNT ====================

    @GetMapping("/utilisateur/{userId}/count")
    public ResponseEntity<Long> countNonLues(
            @PathVariable Long userId) {

        return ResponseEntity.ok(
                notificationService.countNonLues(userId)
        );
    }


    // ==================== MARK AS READ ====================

    @PatchMapping("/{id}/lire")
    public ResponseEntity<NotificationResponse> marquerCommeLue(
            @PathVariable Long id,
            @RequestParam Long userId) {

        return ResponseEntity.ok(
                notificationService.marquerCommeLue(id, userId)
        );
    }


    // ==================== MARK ALL AS READ ====================

    @PatchMapping("/utilisateur/{userId}/lire-toutes")
    public ResponseEntity<Void> marquerToutesCommeLues(
            @PathVariable Long userId) {

        notificationService.marquerToutesCommeLues(userId);

        return ResponseEntity.noContent().build();
    }

}

