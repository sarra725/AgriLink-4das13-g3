package com.example.AuthService.dto;

import com.example.AuthService.enumeration.Role;
import jakarta.validation.constraints.NotNull;

public record RoleRequest(

        @NotNull
        Role role

) {}