package com.agrilink.transport_service.model;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

import org.springframework.data.annotation.Id;

/**
 * Informations communes d'une personne (classe de base).
 * Transporteur hérite de User : il ajoute ses propres champs (zones, validation...).
 * Pas de mot de passe : il reste dans le microservice Utilisateurs.
 */
@Getter
@Setter
@NoArgsConstructor
@SuperBuilder
public class User {

    @Id
    private String id;

    private String nom;

    private String prenom;

    private String email;

    private String telephone;

    private String nomEntreprise;
}