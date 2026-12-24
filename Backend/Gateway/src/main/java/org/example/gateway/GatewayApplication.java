package org.example.gateway;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.context.annotation.Bean;
import org.springframework.cloud.gateway.route.RouteLocator;
import org.springframework.cloud.gateway.route.builder.RouteLocatorBuilder;
import java.util.List;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.reactive.CorsWebFilter;
import org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource;

@EnableDiscoveryClient
@SpringBootApplication
public class GatewayApplication {

	public static void main(String[] args) {
		SpringApplication.run(GatewayApplication.class, args);
	}
    @Bean
    public RouteLocator agrilinkRoutes(RouteLocatorBuilder builder) {
        return builder.routes()
                // Gestion des exploitations
                .route("exploitation", r -> r.path("/exploitation/**")
                        .filters(f -> f.stripPrefix(1)
                                .dedupeResponseHeader("Access-Control-Allow-Origin Access-Control-Allow-Credentials", "RETAIN_FIRST"))
                        .uri("lb://exploitation-service"))
                // Marché
                .route("marche", r -> r.path("/marche/**")
                        .filters(f -> f.stripPrefix(1)
                                .removeRequestHeader("Origin")
                                .dedupeResponseHeader("Access-Control-Allow-Origin Access-Control-Allow-Credentials", "RETAIN_FIRST"))
                        .uri("lb://farmshopservice"))
                // Transport
                .route("transport", r -> r.path("/transport/**")
                        .filters(f -> f.stripPrefix(1))
                        .uri("lb://transport-service"))

                .route("publication", r -> r.path("/publication/**")
                        .filters(f -> f.stripPrefix(1)
                                .removeRequestHeader("Origin"))
                        .uri("lb://publication-service"))

                // Santé des cultures
                .route("health", r -> r.path("/health/**")
                        .filters(f -> f.stripPrefix(1)
                                .removeRequestHeader("Origin"))
                        .uri("lb://health-service"))
                // Service commun : Utilisateur & Sécurité
                .route("user", r -> r.path("/user/**")
                        .filters(f -> f.stripPrefix(1))
                        .uri("lb://user-service"))

                // AuthService : Keycloak et gestion des utilisateurs
                .route("auth", r -> r.path("/auth/**")
                        .filters(f -> f.stripPrefix(1))
                        .uri("lb://AuthService"))

                .build();


    }
    @Bean
    public CorsWebFilter corsWebFilter() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of("http://localhost:4200"));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return new CorsWebFilter(source);
    }
}
