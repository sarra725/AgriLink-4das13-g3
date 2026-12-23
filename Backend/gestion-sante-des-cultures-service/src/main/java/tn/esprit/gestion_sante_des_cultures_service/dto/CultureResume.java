package tn.esprit.gestion_sante_des_cultures_service.dto;

/** Une culture d'exploitation-service, avec seulement ce qu'il faut pour la liste de la page. */
public record CultureResume(Long id, String typeCulture, String variete, String statut,
                            String nomParcelle, Long idFerme) {
}
