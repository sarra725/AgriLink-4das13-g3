package com.example.FarmShopService;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.servers.Server;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;

@SpringBootApplication
@EnableFeignClients

@SecurityScheme(
		name = "bearerAuth",
		type = SecuritySchemeType.HTTP,
		scheme = "bearer",
		bearerFormat = "JWT"
)

@OpenAPIDefinition(
		info = @Info(
				title = "AgriLink - Microservice Marché",
				version = "1.0"
		),
		servers = {
				@Server(
						url = "http://localhost:8080/marche",
						description = "Via l'API Gateway"
				),
				@Server(
						url = "http://localhost:8084",
						description = "Accès direct au microservice"
				)
		},
		security = {
				@SecurityRequirement(name = "bearerAuth")
		}
)
public class FarmShopServiceApplication {

	public static void main(String[] args) {

		SpringApplication.run(
				FarmShopServiceApplication.class,
				args
		);

	}
}