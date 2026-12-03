package com.example.AuthService.security;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.jwk.source.JWKSource;
import com.nimbusds.jose.jwk.source.JWKSourceBuilder;
import com.nimbusds.jose.proc.JWSVerificationKeySelector;
import com.nimbusds.jose.proc.SecurityContext;

import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.proc.DefaultJWTClaimsVerifier;
import com.nimbusds.jwt.proc.DefaultJWTProcessor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.util.Collection;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

@Component
public class JwtValidator {

    private final DefaultJWTProcessor<SecurityContext>
            jwtProcessor;

    public JwtValidator(

            @Value("${keycloak.jwks-url}")
            String jwksUrl,

            @Value("${keycloak.issuer}")
            String issuer,

            @Value("${keycloak.audience}")
            String audience

    ) throws Exception {

        JWKSource<SecurityContext> jwkSource =
                JWKSourceBuilder
                        .<SecurityContext>create(
                                URI.create(jwksUrl).toURL()
                        )
                        .build();

        jwtProcessor = new DefaultJWTProcessor<>();

        jwtProcessor.setJWSKeySelector(

                new JWSVerificationKeySelector<>(
                        JWSAlgorithm.RS256,
                        jwkSource
                )
        );

        DefaultJWTClaimsVerifier<SecurityContext>
                claimsVerifier =
                new DefaultJWTClaimsVerifier<>(

                        new java.util.HashSet<>(Set.of(audience)),

                        new JWTClaimsSet.Builder()
                                .issuer(issuer)
                                .claim("typ", "Bearer")
                                .build(),

                        Set.of(
                                "sub",
                                "exp",
                                "iat",
                                "iss",
                                "aud"
                        ),

                        Set.of()
                );

        claimsVerifier.setMaxClockSkew(30);

        jwtProcessor.setJWTClaimsSetVerifier(
                claimsVerifier
        );
    }

    public AuthenticatedUser validate(String token)
            throws Exception {

        JWTClaimsSet claims =
                jwtProcessor.process(token, null);

        String keycloakId = claims.getSubject();

        if (keycloakId == null ||
                keycloakId.isBlank()) {

            throw new IllegalArgumentException(
                    "Identifiant JWT invalide"
            );
        }

        String email =
                claims.getStringClaim("email");

        Set<String> roles = new HashSet<>();

        Map<String, Object> realmAccess =
                claims.getJSONObjectClaim(
                        "realm_access"
                );

        if (realmAccess != null) {

            Object roleValues =
                    realmAccess.get("roles");

            if (roleValues instanceof Collection<?> values) {

                for (Object value : values) {

                    if (value instanceof String role) {
                        roles.add(role);
                    }
                }
            }
        }

        return new AuthenticatedUser(
                keycloakId,
                email,
                Set.copyOf(roles)
        );
    }
}
