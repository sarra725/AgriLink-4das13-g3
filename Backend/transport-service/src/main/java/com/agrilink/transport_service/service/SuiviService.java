
package com.agrilink.transport_service.service;

import com.agrilink.transport_service.dto.EvenementResponse;
import com.agrilink.transport_service.enums.StatutLivraison;
import com.agrilink.transport_service.enums.TypeEvenement;
import com.agrilink.transport_service.exception.ResourceNotFoundException;
import com.agrilink.transport_service.model.EvenementSuivi;
import com.agrilink.transport_service.model.Livraison;
import com.agrilink.transport_service.repository.LivraisonRepository;

import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class SuiviService {

    private final LivraisonRepository livraisonRepository;

    public SuiviService(LivraisonRepository livraisonRepository) {
        this.livraisonRepository = livraisonRepository;
    }

    // ENREGISTRER UN EVENEMENT
    public void enregistrer(
            String livraisonId,
            TypeEvenement type,
            StatutLivraison nouveauStatut,
            String commentaire) {

        Livraison livraison = trouverLivraison(livraisonId);

        EvenementSuivi evenement = new EvenementSuivi();

        evenement.setType(type);
        evenement.setNouveauStatut(nouveauStatut);
        evenement.setCommentaire(commentaire);
        evenement.setDateHeureEvenement(LocalDateTime.now());

        livraison.getEvenements().add(evenement);

        livraisonRepository.save(livraison);
    }

    // CONSULTER L'HISTORIQUE
    public List<EvenementResponse> historique(String livraisonId) {

        Livraison livraison = trouverLivraison(livraisonId);

        return livraison.getEvenements()
                .stream()
                .map(e -> new EvenementResponse(
                        String.valueOf(e.getId()),
                        e.getType(),
                        e.getNouveauStatut(),
                        e.getCommentaire(),
                        e.getDateHeureEvenement()
                ))
                .toList();
    }

    // SUPPRIMER L'HISTORIQUE
    public void supprimerParLivraison(String livraisonId) {

        Livraison livraison = trouverLivraison(livraisonId);

        livraison.getEvenements().clear();

        livraisonRepository.save(livraison);
    }

    // RECHERCHER UNE LIVRAISON
    private Livraison trouverLivraison(String id) {

        return livraisonRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Livraison introuvable : " + id
                        )
                );
    }
}
