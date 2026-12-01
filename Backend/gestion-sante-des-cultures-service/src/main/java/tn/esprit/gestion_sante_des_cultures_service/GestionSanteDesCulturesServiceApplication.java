package tn.esprit.gestion_sante_des_cultures_service;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;

/**
 * AgriLink - microservice Crop Health (santé des cultures).
 * <p>
 * Administrateur : gère les plantes, symptômes, maladies, règles de diagnostic et traitements.
 * Agriculteur : choisit une plante, coche les symptômes observés et lance un diagnostic.
 * Il possède sa propre base MySQL (crop_health_db) et s'enregistre auprès d'Eureka (nom : crop-health-service),
 * ce qui permet à l'API Gateway de le joindre avec lb://crop-health-service.
 */
@SpringBootApplication
@EnableDiscoveryClient
public class GestionSanteDesCulturesServiceApplication {

	public static void main(String[] args) {
		SpringApplication.run(GestionSanteDesCulturesServiceApplication.class, args);
	}

}
