package com.example.AuthService.ImplServices;

import com.example.AuthService.dto.UserRequest;
import com.example.AuthService.enumeration.Role;

import jakarta.ws.rs.core.Response;

import lombok.RequiredArgsConstructor;

import org.keycloak.admin.client.CreatedResponseUtil;
import org.keycloak.admin.client.Keycloak;
import org.keycloak.admin.client.resource.RealmResource;
import org.keycloak.admin.client.resource.UserResource;

import org.keycloak.representations.idm.CredentialRepresentation;
import org.keycloak.representations.idm.RoleRepresentation;
import org.keycloak.representations.idm.UserRepresentation;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class KeycloakService {

    private final Keycloak keycloak;

    @Value("${keycloak.realm}")
    private String realm;

    private RealmResource getRealm() {
        return keycloak.realm(realm);
    }

    private UserResource getUser(String keycloakId) {
        return getRealm().users().get(keycloakId);
    }

    // ==========================================
    // Créer un utilisateur dans Keycloak
    // ==========================================

    public String createUser(
            UserRequest request,
            Role role
    ) {

        UserRepresentation user =
                new UserRepresentation();

        user.setUsername(request.email());
        user.setEmail(request.email());
        user.setFirstName(request.prenom());
        user.setLastName(request.nom());
        user.setEnabled(true);
        user.setEmailVerified(false);

        CredentialRepresentation credential =
                new CredentialRepresentation();

        credential.setType(
                CredentialRepresentation.PASSWORD
        );

        credential.setValue(request.password());
        credential.setTemporary(false);

        user.setCredentials(List.of(credential));

        String keycloakId;

        try (Response response =
                     getRealm().users().create(user)) {

            if (response.getStatus() == 409) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Cet utilisateur existe déjà"
                );
            }

            if (response.getStatus() != 201) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Création Keycloak impossible"
                );
            }

            keycloakId =
                    CreatedResponseUtil.getCreatedId(
                            response
                    );
        }

        try {

            assignRole(keycloakId, role);

        } catch (RuntimeException exception) {

            try {
                deleteUser(keycloakId);
            } catch (RuntimeException cleanupError) {
                exception.addSuppressed(cleanupError);
            }

            throw exception;
        }

        return keycloakId;
    }

    // ==========================================
    // Attribuer un rôle métier
    // ==========================================

    public void assignRole(
            String keycloakId,
            Role role
    ) {

        UserResource user = getUser(keycloakId);

        RoleRepresentation newRole =
                getRealm()
                        .roles()
                        .get(role.name())
                        .toRepresentation();

        user.roles()
                .realmLevel()
                .add(List.of(newRole));

        Set<String> businessRoles =
                Arrays.stream(Role.values())
                        .map(Enum::name)
                        .collect(Collectors.toSet());

        List<RoleRepresentation> oldRoles =
                user.roles()
                        .realmLevel()
                        .listAll()
                        .stream()
                        .filter(r ->
                                businessRoles.contains(
                                        r.getName()
                                )
                        )
                        .filter(r ->
                                !r.getName().equals(
                                        role.name()
                                )
                        )
                        .toList();

        if (!oldRoles.isEmpty()) {

            user.roles()
                    .realmLevel()
                    .remove(oldRoles);
        }
    }

    // ==========================================
    // Modifier le nom et le prénom
    // ==========================================

    public void updateUser(
            String keycloakId,
            String nom,
            String prenom
    ) {

        UserResource resource = getUser(keycloakId);

        UserRepresentation user =
                resource.toRepresentation();

        user.setLastName(nom);
        user.setFirstName(prenom);

        resource.update(user);
    }

    // ==========================================
    // Activer ou désactiver un compte
    // ==========================================

    public void setEnabled(
            String keycloakId,
            boolean enabled
    ) {

        UserResource resource = getUser(keycloakId);

        UserRepresentation user =
                resource.toRepresentation();

        user.setEnabled(enabled);

        resource.update(user);

        if (!enabled) {
            resource.logout();
        }
    }

    public boolean isEnabled(String keycloakId) {

        return Boolean.TRUE.equals(
                getUser(keycloakId)
                        .toRepresentation()
                        .isEnabled()
        );
    }

    // ==========================================
    // Récupérer les rôles actuels
    // ==========================================

    public Set<String> getRoles(String keycloakId) {

        return getUser(keycloakId)
                .roles()
                .realmLevel()
                .listEffective()
                .stream()
                .map(RoleRepresentation::getName)
                .collect(Collectors.toSet());
    }

    // ==========================================
    // Consulter un utilisateur
    // ==========================================

    public UserRepresentation getUserDetails(
            String keycloakId
    ) {

        return getUser(keycloakId)
                .toRepresentation();
    }

    // ==========================================
    // Déconnexion
    // ==========================================

    public void logoutUser(String keycloakId) {

        getUser(keycloakId).logout();
    }

    // ==========================================
    // Réinitialisation du mot de passe
    // ==========================================

    public void resetPassword(String keycloakId) {

        getUser(keycloakId)
                .executeActionsEmail(
                        List.of("UPDATE_PASSWORD")
                );
    }

    // ==========================================
    // Suppression technique dans Keycloak
    // ==========================================

    public void deleteUser(String keycloakId) {

        getUser(keycloakId).remove();
    }
}