package com.example.FarmShopService.dto;

import com.example.FarmShopService.enumeration.Role;

public record AuthProfile(

        Long id,

        String keycloakId,

        String nom,

        String prenom,

        String email,

        String telephone,

        String adresse,

        String imageUrl,

        String entreprise,

        Boolean actif,

        Role role

) {}