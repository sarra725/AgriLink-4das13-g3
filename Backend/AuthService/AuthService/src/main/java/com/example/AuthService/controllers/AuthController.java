package com.example.AuthService.controllers;

import com.example.AuthService.dto.*;
import com.example.AuthService.entities.User;
import com.example.AuthService.enumeration.Role;
import com.example.AuthService.Interfservices.IAuthService;
import com.example.AuthService.security.AuthenticatedUser;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication")
public class AuthController {

    private final IAuthService authService;

    // ==========================================
    // Inscription publique
    // ==========================================

    @PostMapping("/register")
    public ResponseEntity<User> register(

            @Valid @RequestBody UserRequest request

    ) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(authService.register(request));
    }

    // ==========================================
    // Création par ADMIN
    // ==========================================

    @PostMapping("/user")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<User> createUser(

            @RequestAttribute("authenticatedUser")
            AuthenticatedUser currentUser,

            @Valid @RequestBody UserRequest request

    ) {

        requireAdmin(currentUser);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(authService.createUser(request));
    }

    // ==========================================
    // Tous les utilisateurs
    // ==========================================

    @GetMapping("/users")
    @SecurityRequirement(name = "bearerAuth")
    public List<User> getAllUsers(

            @RequestAttribute("authenticatedUser")
            AuthenticatedUser currentUser

    ) {

        requireAdmin(currentUser);

        return authService.getAllUsers();
    }

    // ==========================================
    // Utilisateur par ID
    // ==========================================

    @GetMapping("/user/{id}")
    @SecurityRequirement(name = "bearerAuth")
    public User getUserById(

            @RequestAttribute("authenticatedUser")
            AuthenticatedUser currentUser,

            @PathVariable Long id

    ) {

        requireAdmin(currentUser);

        return authService.getUserById(id);
    }

    // ==========================================
    // Modifier un utilisateur
    // ==========================================

    @PutMapping("/user/{id}")
    @SecurityRequirement(name = "bearerAuth")
    public User updateUser(

            @RequestAttribute("authenticatedUser")
            AuthenticatedUser currentUser,

            @PathVariable Long id,

            @Valid
            @RequestBody UserUpdateRequest request

    ) {

        requireAdmin(currentUser);

        return authService.updateUser(id, request);
    }

    // ==========================================
    // Suppression logique
    // ==========================================

    @DeleteMapping("/user/{id}")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> deleteUser(

            @RequestAttribute("authenticatedUser")
            AuthenticatedUser currentUser,

            @PathVariable Long id

    ) {

        requireAdmin(currentUser);

        preventSelfAdministration(currentUser, id);

        authService.deleteUser(id);

        return ResponseEntity.noContent().build();
    }

    // ==========================================
    // Activer un compte
    // ==========================================

    @PatchMapping("/user/{id}/activer")
    @SecurityRequirement(name = "bearerAuth")
    public User activateUser(

            @RequestAttribute("authenticatedUser")
            AuthenticatedUser currentUser,

            @PathVariable Long id

    ) {

        requireAdmin(currentUser);

        return authService.activateUser(id);
    }

    // ==========================================
    // Désactiver un compte
    // ==========================================

    @PatchMapping("/user/{id}/desactiver")
    @SecurityRequirement(name = "bearerAuth")
    public User deactivateUser(

            @RequestAttribute("authenticatedUser")
            AuthenticatedUser currentUser,

            @PathVariable Long id

    ) {

        requireAdmin(currentUser);

        preventSelfAdministration(currentUser, id);

        return authService.deactivateUser(id);
    }

    // ==========================================
    // Changer le rôle
    // ==========================================

    @PatchMapping("/user/{id}/role")
    @SecurityRequirement(name = "bearerAuth")
    public User changeRole(

            @RequestAttribute("authenticatedUser")
            AuthenticatedUser currentUser,

            @PathVariable Long id,

            @Valid @RequestBody RoleRequest request

    ) {

        requireAdmin(currentUser);

        preventSelfAdministration(currentUser, id);

        return authService.changeRole(
                id,
                request.role()
        );
    }

    // ==========================================
    // Filtrer par rôle
    // ==========================================

    @GetMapping("/users/role/{role}")
    @SecurityRequirement(name = "bearerAuth")
    public List<User> getUsersByRole(

            @RequestAttribute("authenticatedUser")
            AuthenticatedUser currentUser,

            @PathVariable Role role

    ) {

        requireAdmin(currentUser);

        return authService.getUsersByRole(role);
    }

    // ==========================================
    // Utilisateurs actifs
    // ==========================================

    @GetMapping("/users/actifs")
    @SecurityRequirement(name = "bearerAuth")
    public List<User> getActiveUsers(

            @RequestAttribute("authenticatedUser")
            AuthenticatedUser currentUser

    ) {

        requireAdmin(currentUser);

        return authService.getActiveUsers();
    }

    // ==========================================
    // Utilisateurs inactifs
    // ==========================================

    @GetMapping("/users/inactifs")
    @SecurityRequirement(name = "bearerAuth")
    public List<User> getInactiveUsers(

            @RequestAttribute("authenticatedUser")
            AuthenticatedUser currentUser

    ) {

        requireAdmin(currentUser);

        return authService.getInactiveUsers();
    }

    // ==========================================
    // Recherche
    // ==========================================

    @GetMapping("/users/recherche")
    @SecurityRequirement(name = "bearerAuth")
    public List<User> searchUsers(

            @RequestAttribute("authenticatedUser")
            AuthenticatedUser currentUser,

            @RequestParam String motCle

    ) {

        requireAdmin(currentUser);

        return authService.searchUsers(motCle);
    }

    // ==========================================
    // Statistiques
    // ==========================================

    @GetMapping("/users/statistiques")
    @SecurityRequirement(name = "bearerAuth")
    public UserStatisticsResponse getStatistics(

            @RequestAttribute("authenticatedUser")
            AuthenticatedUser currentUser

    ) {

        requireAdmin(currentUser);

        return authService.getStatistics();
    }

    // ==========================================
    // Mon profil
    // ==========================================

    @GetMapping("/myProfile")
    @SecurityRequirement(name = "bearerAuth")
    public User getMyProfile(

            @RequestAttribute("authenticatedUser")
            AuthenticatedUser currentUser

    ) {

        User user = authService.getMyProfile(
                currentUser.keycloakId()
        );

        if (!Boolean.TRUE.equals(user.getActif()) ||
                user.getRole() == null ||
                !currentUser.hasRole(user.getRole().name())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Compte inactif ou rôle non autorisé"
            );

        }

        return user;
    }

    // ==========================================
    // Modifier mon profil
    // ==========================================

    @PutMapping("/myProfile")
    @SecurityRequirement(name = "bearerAuth")
    public User updateMyProfile(

            @RequestAttribute("authenticatedUser")
            AuthenticatedUser currentUser,

            @Valid
            @RequestBody UserUpdateRequest request

    ) {

        return authService.updateMyProfile(
                currentUser.keycloakId(),
                request
        );
    }

    // ==========================================
    // Réinitialisation du mot de passe
    // ==========================================

//    @PostMapping("/user/{id}/reset-password")
//    @SecurityRequirement(name = "bearerAuth")
//    public ResponseEntity<Void> resetPassword(
//
//            @RequestAttribute("authenticatedUser")
//            AuthenticatedUser currentUser,
//
//            @PathVariable Long id
//
//    ) {
//
//        requireAdmin(currentUser);
//
//        authService.resetPassword(id);
//
//        return ResponseEntity.noContent().build();
//    }

    // ==========================================
    // Déconnexion
    // ==========================================

    @PostMapping("/logout")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> logout(

            @RequestAttribute("authenticatedUser")
            AuthenticatedUser currentUser

    ) {

        authService.logout(
                currentUser.keycloakId()
        );

        return ResponseEntity.noContent().build();
    }

    // ==========================================
    // Vérifier le rôle ADMIN
    // ==========================================

    private void requireAdmin(
            AuthenticatedUser currentUser
    ) {

        if (!currentUser.hasRole("ADMIN")) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Accès réservé aux administrateurs"
            );
        }
    }

    // ==========================================
    // Empêcher un administrateur de se bloquer
    // ==========================================

    private void preventSelfAdministration(

            AuthenticatedUser currentUser,

            Long targetId

    ) {

        User target =
                authService.getUserById(targetId);

        if (target.getKeycloakId().equals(
                currentUser.keycloakId()
        )) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Action interdite sur votre propre compte"
            );
        }
    }
}