package tn.esprit.gestion_sante_des_cultures_service.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI cropHealthOpenApi(@Value("${server.port:8081}") String port) {
        return new OpenAPI()
                .info(new Info()
                        .title("AgriLink - Crop Health API")
                        .version("1.0.0")
                        .description("Microservice Crop Health : gestion des plantes, symptômes, maladies, règles de " +
                                "diagnostic et traitements (administrateur) ; questionnaire et diagnostic des " +
                                "maladies (agriculteur)."))
                // Bouton « Authorize » dans Swagger : on y colle le token de Keycloak
                .components(new Components().addSecuritySchemes("bearerAuth", new SecurityScheme()
                        .type(SecurityScheme.Type.HTTP).scheme("bearer").bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList("bearerAuth"))
                .servers(List.of(
                        new Server().url("http://localhost:8080/health").description("Via l'API Gateway"),
                        new Server().url("http://localhost:" + port).description("Accès direct au microservice")));
    }
}
