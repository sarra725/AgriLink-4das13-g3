package tn.esprit.gestion_sante_des_cultures_service.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * CORS : autorise la page Angular (http://localhost:4200) à appeler ce microservice directement.
 * Sans cela, le navigateur bloque les appels d'un port vers un autre.
 */
@Configuration
public class CorsConfig implements WebMvcConfigurer {

    private final String origines;

    public CorsConfig(@Value("${agrilink.cors.origines:http://localhost:4200}") String origines) {
        this.origines = origines;
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins(origines.split(","))
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("*");
    }
}
