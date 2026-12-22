package tn.esprit.gestion_sante_des_cultures_service.dto;

/** Une ferme d'exploitation-service, avec seulement ce qu'il faut pour la liste de la page. */
public record FermeResume(Long id, String nom, Long idAgriculteur) {
}
