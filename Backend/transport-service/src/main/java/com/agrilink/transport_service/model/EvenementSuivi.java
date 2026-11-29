package com.agrilink.transport_service.model;

import com.agrilink.transport_service.enums.StatutLivraison;
import com.agrilink.transport_service.enums.TypeEvenement;

import java.time.LocalDateTime;

/** Événement stocké dans la liste "evenements" de la livraison (id texte généré, ex. UUID). */
public class EvenementSuivi {

    private String id;
    private TypeEvenement type;
    private StatutLivraison nouveauStatut;
    private String commentaire;
    private LocalDateTime dateHeureEvenement;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public TypeEvenement getType() { return type; }
    public void setType(TypeEvenement type) { this.type = type; }
    public StatutLivraison getNouveauStatut() { return nouveauStatut; }
    public void setNouveauStatut(StatutLivraison nouveauStatut) { this.nouveauStatut = nouveauStatut; }
    public String getCommentaire() { return commentaire; }
    public void setCommentaire(String commentaire) { this.commentaire = commentaire; }
    public LocalDateTime getDateHeureEvenement() { return dateHeureEvenement; }
    public void setDateHeureEvenement(LocalDateTime dateHeureEvenement) { this.dateHeureEvenement = dateHeureEvenement; }
}
