package com.example.FarmShopService;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.servers.Server;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;

@SpringBootApplication
@EnableFeignClients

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