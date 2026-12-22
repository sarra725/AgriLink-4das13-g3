package tn.esprit.gestion_sante_des_cultures_service;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import tn.esprit.gestion_sante_des_cultures_service.client.FermeClient;

/** Remplace exploitation-service pendant les tests : pas besoin de le démarrer. */
@TestConfiguration
public class FauxServicesConfig {

    @Bean
    @Primary
    public FermeClient fauxFermeClient() {
        return new FermeClient(null) {
            @Override
            public void verifierFerme(Long farmId, Long userId) {
                // toutes les fermes sont acceptées pendant les tests
            }
        };
    }
}
