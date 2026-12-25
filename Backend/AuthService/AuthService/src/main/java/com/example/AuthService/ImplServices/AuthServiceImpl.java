package com.example.AuthService.ImplServices;

import com.example.AuthService.dto.*;
import com.example.AuthService.entities.User;
import com.example.AuthService.enumeration.Role;
import com.example.AuthService.Interfservices.IAuthService;
import com.example.AuthService.repositories.UserRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements IAuthService {

    private final UserRepository userRepository;

    private final KeycloakService keycloakService;


    @Override
    public User register(UserRequest request) {

        if (request.role() != Role.CLIENT &&
                request.role() != Role.AGRICULTEUR&&
                request.role() != Role.TRANSPORTEUR) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Inscription réservée aux clients et agriculteurs"
            );
        }

        return saveNewUser(request, request.role());
    }
    // ==========================================
    // Création par un administrateur
    // ==========================================

    @Override
    public User createUser(UserRequest request) {

        if (request.role() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Le rôle est obligatoire"
            );
        }

        return saveNewUser(
                request,
                request.role()
        );
    }

    // ==========================================
    // Création commune PostgreSQL + Keycloak
    // ==========================================

    private User saveNewUser(
            UserRequest request,
            Role role
    ) {

        String email = request.email()
                .trim()
                .toLowerCase(Locale.ROOT);

        if (userRepository.existsByEmailIgnoreCase(email)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email déjà utilisé"
            );
        }

        UserRequest normalizedRequest =
                new UserRequest(
                        request.nom(),
                        request.prenom(),
                        email,
                        request.password(),
                        role,
                        request.telephone(),
                        request.adresse(),
                        request.imageUrl(),
                        request.entreprise()
                );

        // 1. Création dans Keycloak

        String keycloakId =
                keycloakService.createUser(
                        normalizedRequest,
                        role
                );

        // 2. Création dans PostgreSQL

        User user = new User();

        user.setKeycloakId(keycloakId);
        user.setNom(request.nom());
        user.setPrenom(request.prenom());
        user.setEmail(email);
        user.setTelephone(request.telephone());
        user.setAdresse(request.adresse());
        user.setImageUrl(request.imageUrl());
        user.setEntreprise(request.entreprise());
        user.setRole(role);
        user.setActif(true);

        try {

            return userRepository.saveAndFlush(user);

        } catch (RuntimeException exception) {

            // Compensation si PostgreSQL échoue

            compensate(
                    exception,
                    () -> keycloakService.deleteUser(
                            keycloakId
                    )
            );

            throw exception;
        }
    }

    // ==========================================
    // Consulter tous les utilisateurs
    // ==========================================

    @Override
    public List<User> getAllUsers() {

        return userRepository.findAll();
    }

    // ==========================================
    // Consulter un utilisateur par ID
    // ==========================================

    @Override
    public User getUserById(Long id) {

        return userRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Utilisateur introuvable"
                        )
                );
    }

    // ==========================================
    // Consulter son propre profil
    // ==========================================

    @Override
    public User getMyProfile(String keycloakId) {

        return userRepository
                .findByKeycloakId(keycloakId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Profil utilisateur introuvable"
                        )
                );
    }

    // ==========================================
    // Modifier un utilisateur
    // ==========================================

    @Override
    public User updateUser(
            Long id,
            UserUpdateRequest request
    ) {

        User user = getUserById(id);

        return updateProfile(user, request);
    }

    // ==========================================
    // Modifier son propre profil
    // ==========================================

    @Override
    public User updateMyProfile(
            String keycloakId,
            UserUpdateRequest request
    ) {

        User user = getMyProfile(keycloakId);

        return updateProfile(user, request);
    }

    private User updateProfile(
            User user,
            UserUpdateRequest request
    ) {

        String oldNom = user.getNom();
        String oldPrenom = user.getPrenom();

        keycloakService.updateUser(
                user.getKeycloakId(),
                request.nom(),
                request.prenom()
        );

        user.setNom(request.nom());
        user.setPrenom(request.prenom());
        user.setTelephone(request.telephone());
        user.setAdresse(request.adresse());
        user.setImageUrl(request.imageUrl());
        user.setEntreprise(request.entreprise());

        try {

            return userRepository.saveAndFlush(user);

        } catch (RuntimeException exception) {

            compensate(
                    exception,
                    () -> keycloakService.updateUser(
                            user.getKeycloakId(),
                            oldNom,
                            oldPrenom
                    )
            );

            throw exception;
        }
    }

    // ==========================================
    // Suppression logique
    // ==========================================

    @Override
    public void deleteUser(Long id) {

        deactivateUser(id);
    }

    // ==========================================
    // Activer un utilisateur
    // ==========================================

    @Override
    public User activateUser(Long id) {

        return changeActiveState(id, true);
    }

    // ==========================================
    // Désactiver un utilisateur
    // ==========================================

    @Override
    public User deactivateUser(Long id) {

        return changeActiveState(id, false);
    }

    private User changeActiveState(
            Long id,
            boolean actif
    ) {

        User user = getUserById(id);

        boolean oldState =
                Boolean.TRUE.equals(user.getActif());

        keycloakService.setEnabled(
                user.getKeycloakId(),
                actif
        );

        user.setActif(actif);

        try {

            return userRepository.saveAndFlush(user);

        } catch (RuntimeException exception) {

            compensate(
                    exception,
                    () -> keycloakService.setEnabled(
                            user.getKeycloakId(),
                            oldState
                    )
            );

            throw exception;
        }
    }

    // ==========================================
    // Modifier le rôle
    // ==========================================

    @Override
    public User changeRole(Long id, Role role) {

        User user = getUserById(id);

        Role oldRole = user.getRole();

        try {

            keycloakService.assignRole(
                    user.getKeycloakId(),
                    role
            );

            keycloakService.logoutUser(
                    user.getKeycloakId()
            );

            user.setRole(role);

            return userRepository.saveAndFlush(user);

        } catch (RuntimeException exception) {

            compensate(
                    exception,
                    () -> keycloakService.assignRole(
                            user.getKeycloakId(),
                            oldRole
                    )
            );

            throw exception;
        }
    }

    // ==========================================
    // Filtrer par rôle
    // ==========================================

    @Override
    public List<User> getUsersByRole(Role role) {

        return userRepository.findByRole(role);
    }

    // ==========================================
    // Utilisateurs actifs
    // ==========================================

    @Override
    public List<User> getActiveUsers() {

        return userRepository.findByActif(true);
    }

    // ==========================================
    // Utilisateurs inactifs
    // ==========================================

    @Override
    public List<User> getInactiveUsers() {

        return userRepository.findByActif(false);
    }

    // ==========================================
    // Recherche
    // ==========================================

    @Override
    public List<User> searchUsers(String motCle) {

        return userRepository
                .findByNomContainingIgnoreCaseOrPrenomContainingIgnoreCaseOrEmailContainingIgnoreCase(
                        motCle,
                        motCle,
                        motCle
                );
    }

    // ==========================================
    // Statistiques
    // ==========================================

    @Override
    public UserStatisticsResponse getStatistics() {

        return new UserStatisticsResponse(

                userRepository.count(),

                userRepository.countByActif(true),

                userRepository.countByActif(false),

                userRepository.countByRole(Role.ADMIN),

                userRepository.countByRole(Role.CLIENT),

                userRepository.countByRole(
                        Role.AGRICULTEUR
                ),

                userRepository.countByRole(
                        Role.TRANSPORTEUR
                )
        );
    }

    // ==========================================
    // Réinitialiser le mot de passe
    // ==========================================

    @Override
    public void resetPassword(Long id) {

        User user = getUserById(id);

        keycloakService.resetPassword(
                user.getKeycloakId()
        );
    }

    // ==========================================
    // Déconnexion
    // ==========================================

    @Override
    public void logout(String keycloakId) {

        keycloakService.logoutUser(keycloakId);
    }

    // ==========================================
    // Compensation en cas d'échec
    // ==========================================

    private void compensate(
            RuntimeException original,
            Runnable action
    ) {

        try {

            action.run();

        } catch (RuntimeException cleanupError) {

            original.addSuppressed(cleanupError);
        }
    }
}