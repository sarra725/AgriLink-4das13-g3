package com.example.FarmShopService.controllers;

import com.example.FarmShopService.entities.Commande;
import com.example.FarmShopService.entities.LigneCommande;
import com.example.FarmShopService.repositories.CommandeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;

/** Lecture d'une commande par les autres microservices. */
@RestController
@RequestMapping("/interne/commandes")
@RequiredArgsConstructor
public class InterneCommandeController {

    private final CommandeRepository commandes;

    public record CommandeTransport(
            Long idCommande, String statut, Long idClient, Long idVendeur,
            Long idLot, double quantiteKg, String adresseLivraison,
            BigDecimal montantTotal) {
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<CommandeTransport> lire(@PathVariable Long id) {
        Commande c = commandes.findById(id).orElse(null);
        if (c == null) {
            return ResponseEntity.notFound().build();
        }

        Long idLot = null;
        double quantiteKg = 0;
        for (LigneCommande ligne : c.getLignesCommandes()) {
            idLot = ligne.getOffreProduit().getLotId();
            quantiteKg += ligne.getQte();
        }

        return ResponseEntity.ok(new CommandeTransport(
                c.getId(), c.getStatut().name(),
                c.getClient().getAuthUserId(), c.getAgriculteur().getAuthUserId(),
                idLot, quantiteKg, c.getAdresseLivraison(),
                c.getMontantTotal()));
    }
}