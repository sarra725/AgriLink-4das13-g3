package com.example.AuthService;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.servers.Server;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
@OpenAPIDefinition(
		info = @Info(
				title = "AgriLink - Microservice Authentification",
				version = "1.0"
		),
		servers = {
				@Server(
						url = "http://localhost:8080/auth",
						description = "Via l'API Gateway"
				),
				@Server(
						url = "http://localhost:8086",
						description = "Accès direct au microservice"
				)
		}
)
@SecurityScheme(
		name = "bearerAuth",
		type = SecuritySchemeType.HTTP,
		scheme = "bearer",
		bearerFormat = "JWT"
)
public class AuthServiceApplication {

	public static void main(String[] args) {
		SpringApplication.run(
				AuthServiceApplication.class, args
		);
	}
}