package com.example.AuthService.dto;

import com.example.AuthService.enumeration.Role;
import jakarta.validation.constraints.*;

public record UserRequest(

        @NotBlank
        String nom,

        @NotBlank
        String prenom,

        @NotBlank
        @Email
        String email,

        @NotBlank
        @Size(min = 12, max = 128)
        String password,

        Role role,

        String telephone,

        String adresse,

        String imageUrl,

        String entreprise

) {}