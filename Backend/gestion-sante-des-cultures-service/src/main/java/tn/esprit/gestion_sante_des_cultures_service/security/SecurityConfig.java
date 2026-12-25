package tn.esprit.gestion_sante_des_cultures_service.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;

/**
 * Sécurité avec le token Keycloak (même principe que exploitation-service).
 * - Swagger : public.
 * - Lire les plantes actives et leur questionnaire : public.
 * - Catalogue de l'administrateur (/api/admin/**) : rôle ADMIN.
 * - Diagnostics, fermes et cultures de l'agriculteur : rôle AGRICULTEUR (ou ADMIN).
 * Sans token : 401. Mauvais rôle : 403.
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private static final String ADMIN = "ADMIN";
    private static final String AGRICULTEUR = "AGRICULTEUR";

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(Customizer.withDefaults()) // utilise CorsConfig (appel direct depuis localhost:4200)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        // Documentation et erreurs : publiques
                        .requestMatchers("/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**",
                                "/actuator/**", "/error").permitAll()

                        // Lecture des plantes actives et de leur questionnaire : publique
                        .requestMatchers(HttpMethod.GET, "/api/plants", "/api/plants/**").permitAll()

                        // Catalogue (plantes, symptômes, maladies, règles, traitements) : administrateur
                        .requestMatchers("/api/admin/**").hasRole(ADMIN)

                        // Diagnostics, fermes et cultures : agriculteur (ou administrateur)
                        .requestMatchers("/api/diagnoses/**", "/api/exploitation/**").hasAnyRole(ADMIN, AGRICULTEUR)

                        .anyRequest().authenticated())
                .oauth2ResourceServer(oauth -> oauth.jwt(jwt -> jwt.jwtAuthenticationConverter(jwtConverter())))
                .build();
    }

    private JwtAuthenticationConverter jwtConverter() {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(new KeycloakRolesConverter());
        return converter;
    }
}
