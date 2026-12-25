package tn.esprit.gestion_sante_des_cultures_service;

import org.springframework.boot.test.autoconfigure.web.servlet.MockMvcBuilderCustomizer;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

/**
 * Pour les tests du catalogue et du diagnostic : chaque requête part avec un faux token
 * qui a les rôles ADMIN et AGRICULTEUR (Keycloak n'est pas appelé).
 * Les règles de sécurité elles-mêmes sont testées dans SecuriteTest.
 */
@TestConfiguration
public class TokenDeTestConfig {

    @Bean
    public MockMvcBuilderCustomizer tokenParDefaut() {
        return builder -> builder.defaultRequest(get("/").with(jwt().authorities(
                new SimpleGrantedAuthority("ROLE_ADMIN"),
                new SimpleGrantedAuthority("ROLE_AGRICULTEUR"))));
    }
}
