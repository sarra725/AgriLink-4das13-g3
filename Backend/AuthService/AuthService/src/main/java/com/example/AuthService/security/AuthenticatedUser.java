package com.example.AuthService.security;

import java.util.Set;

public record AuthenticatedUser(

        String keycloakId,

        String email,

        Set<String> roles

) {

    public boolean hasRole(String role) {

        return roles.contains(role);
    }
}