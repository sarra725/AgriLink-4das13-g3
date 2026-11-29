
package com.agrilink.transport_service.controller;

import com.agrilink.transport_service.dto.AffectationManuelleRequest;
import com.agrilink.transport_service.model.AffectationLivraison;
import com.agrilink.transport_service.service.AffectationService;
import com.agrilink.transport_service.service.LivraisonService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class AffectationController {

    private final AffectationService service;
    private final LivraisonService livraisonService;

    public AffectationController(
            AffectationService service,
            LivraisonService livraisonService) {
        this.service = service;
        this.livraisonService = livraisonService;
    }

    @PostMapping("/livraisons/{id}/affectations/automatique")
    @ResponseStatus(HttpStatus.CREATED)
    public AffectationLivraison automatique(
            @PathVariable("id") String idLivraison) {

        return service.affecterAutomatiquement(idLivraison);
    }

    @PostMapping("/livraisons/{id}/affectations/manuelle")
    @ResponseStatus(HttpStatus.CREATED)
    public AffectationLivraison manuelle(
            @PathVariable("id") String idLivraison,
            @Valid @RequestBody AffectationManuelleRequest request) {

        return service.affecterManuellement(
                idLivraison,
                request.idVehicule()
        );
    }

    @GetMapping("/affectations")
    public List<AffectationLivraison> lister(
            @RequestParam(name = "idLivraison", required = false)
            String idLivraison,

            @RequestParam(name = "idVehicule", required = false)
            String idVehicule) {

        return service.lister(idLivraison, idVehicule);
    }

    @GetMapping("/affectations/{id}")
    public AffectationLivraison trouver(
            @PathVariable("id") String id) {

        return service.trouver(id);
    }

    @DeleteMapping("/affectations/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void retirer(@PathVariable("id") String id) {

        livraisonService.retirerAffectation(id);
    }
}
