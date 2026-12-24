package com.example.FarmShopService.ImplServices;

import com.example.FarmShopService.dto.AuthProfile;
import com.example.FarmShopService.entities.User;
import com.example.FarmShopService.enumeration.Role;
import com.example.FarmShopService.repositories.UserRepository;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
@Slf4j
@Service
public class FarmShopIdentityService {

    private final UserRepository userRepository;

    private final RestClient authClient;

    public FarmShopIdentityService(

            UserRepository userRepository,

            @Value("${agrilink.auth.base-url}")
            String authBaseUrl

    ) {

        this.userRepository = userRepository;

        SimpleClientHttpRequestFactory factory =
                new SimpleClientHttpRequestFactory();

        factory.setConnectTimeout(Duration.ofSeconds(3));

        factory.setReadTimeout(Duration.ofSeconds(5));

        this.authClient = RestClient.builder()
                .baseUrl(authBaseUrl)
                .requestFactory(factory)
                .build();
    }

    @Transactional
    public User resolveUser(String authorization) {

        if (authorization == null ||
                !authorization.startsWith("Bearer ")) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required"
            );
        }

        AuthProfile profile;

        try {

            profile = authClient.get()

                    .uri("/api/auth/myProfile")

                    .header(
                            "Authorization",
                            authorization
                    )

                    .retrieve()

                    .body(AuthProfile.class);

            log.info(
                    "AuthService profile retrieved successfully"
            );

        } catch (RestClientResponseException ex) {

            int status = ex.getStatusCode().value();

            log.error(
                    "AuthService returned HTTP status: {}",
                    status
            );

            if (status == 401) {

                throw new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid or expired token",
                        ex
                );

            }

            if (status == 403 || status == 404) {

                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Account unavailable",
                        ex
                );

            }

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "AuthService returned HTTP " + status,
                    ex
            );

        } catch (ResourceAccessException ex) {

            log.error(
                    "Cannot connect to AuthService. Cause: {}",
                    ex.getMostSpecificCause()
                            .getClass()
                            .getSimpleName()
            );

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Cannot reach AuthService",
                    ex
            );

        } catch (RestClientException ex) {

            log.error(
                    "AuthService response processing failed. Cause: {}",
                    ex.getMostSpecificCause()
                            .getClass()
                            .getSimpleName()
            );

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid response from AuthService",
                    ex
            );

        }

        // ==================== VALIDATION ====================

        if (profile == null ||
                profile.keycloakId() == null ||
                profile.keycloakId().isBlank() ||
                !Boolean.TRUE.equals(profile.actif())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Invalid or inactive account"
            );
        }

        if (profile.role() != Role.CLIENT &&
                profile.role() != Role.AGRICULTEUR) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Access to Farm Shop denied"
            );
        }

        // ==================== LOCAL USER ====================

        User user = userRepository

                .findByKeycloakId(profile.keycloakId())

                .orElse(null);

        if (user == null) {

            if (userRepository
                    .findByEmail(profile.email())
                    .isPresent()) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Existing Farm Shop account must be linked"
                );
            }

            user = new User();

            user.setKeycloakId(profile.keycloakId());

        } else {

            if (user.getRole() != profile.role()) {

                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Account role must be synchronized"
                );
            }
        }

        // ==================== SYNCHRONIZATION ====================

        if (profile.id() == null) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Missing AuthService user identifier"
            );

        }

        user.setAuthUserId(profile.id());

        user.setNom(profile.nom());

        user.setPrenom(profile.prenom());

        user.setEmail(profile.email());

        user.setTelephone(profile.telephone());

        user.setAdresse(profile.adresse());

        user.setImageUrl(profile.imageUrl());

        user.setEntreprise(profile.entreprise());

        user.setRole(profile.role());

        user.setActif(profile.actif());

        return userRepository.saveAndFlush(user);
    }
}