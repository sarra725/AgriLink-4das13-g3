package com.example.FarmShopService.dto;

import com.example.FarmShopService.enumeration.Role;
import com.example.FarmShopService.enumeration.TypeNotification;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class NotificationResponse {

    private Long id;

    private String titre;

    private String message;

    private TypeNotification type;

    private boolean lue;

    private LocalDateTime dateCreation;

    private Long destinataireId;

    private Role roleDestinataire;

    private Long commandeId;

}