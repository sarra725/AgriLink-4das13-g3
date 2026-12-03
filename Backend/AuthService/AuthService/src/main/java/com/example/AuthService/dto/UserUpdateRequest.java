package com.example.AuthService.dto;

import jakarta.validation.constraints.NotBlank;

public record UserUpdateRequest(

        @NotBlank
        String nom,

        @NotBlank
        String prenom,

        String telephone,

        String adresse,

        String imageUrl,

        String entreprise

) {}