package tn.esprit.gestion_sante_des_cultures_service;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.cloud.openfeign.EnableFeignClients;

/**
 * AgriLink - microservice Crop Health (santé des cultures).
 * <p>
 * Administrateur : gère les plantes, symptômes, maladies, règles de diagnostic et traitements.
 * Agriculteur : choisit une plante, coche les symptômes observés et lance un diagnostic.
 * Il possède sa propre base PostgreSQL (crop_health_db) et s'enregistre auprès d'Eureka (nom : health-service),
 * ce qui permet à l'API Gateway de le joindre avec lb://health-service.
 * Il appelle exploitation-service avec OpenFeign (adresses trouvées dans Eureka).
 */
@SpringBootApplication
@EnableDiscoveryClient
@EnableFeignClients   // active les interfaces @FeignClient du package client
public class GestionSanteDesCulturesServiceApplication {

	public static void main(String[] args) {
		SpringApplication.run(GestionSanteDesCulturesServiceApplication.class, args);
	}

}
