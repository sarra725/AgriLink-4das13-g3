package com.agrilink.transport_service.controller;

import com.agrilink.transport_service.client.LotDto;
import com.agrilink.transport_service.client.LotGateway;
import com.agrilink.transport_service.dto.*;
import com.agrilink.transport_service.model.Itineraire;
import com.agrilink.transport_service.model.Livraison;
import com.agrilink.transport_service.service.LivraisonService;
import com.agrilink.transport_service.enums.StatutLivraison;

import jakarta.validation.Valid;

import java.net.URI;
import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.agrilink.transport_service.client.CommandeDto;
import com.agrilink.transport_service.client.CommandeGateway;
@RestController
@RequestMapping("/livraisons")
public class LivraisonController {

    private final LivraisonService service;
    private final LotGateway lots;
    private final CommandeGateway commandes;

    public LivraisonController(LivraisonService service, LotGateway lots, CommandeGateway commandes) {
        this.service = service;
        this.lots = lots;
        this.commandes = commandes;
    }

    // Communication synchrone : consulter un lot chez Exploitation
    @GetMapping("/lots/{idLot}")
    public LotDto lot(@PathVariable("idLot") Long idLot) {
        return lots.trouverLot(idLot);
    }
    // Communication synchrone 2 : Transport -> Marché
    @GetMapping("/commandes/{idCommande}")
    public CommandeDto commande(@PathVariable Long idCommande) {
        return commandes.trouverCommande(idCommande);
    }
    @PostMapping
    public ResponseEntity<LivraisonResponse> creer(
            @Valid @RequestBody LivraisonRequest r) {

        Livraison l = service.creer(r);

        return ResponseEntity
                .created(URI.create("/livraisons/" + l.getId()))
                .body(LivraisonResponse.de(l));
    }

    @GetMapping
    public List<LivraisonResponse> lister(
            @RequestParam(required = false) StatutLivraison statut,

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate date,

            @RequestParam(required = false) Long idClient,

            @RequestParam(required = false) Long idVendeur,

            @RequestParam(required = false) String idTransporteur) {

        return service.lister(statut, date, idClient, idVendeur, idTransporteur)
                .stream()
                .map(LivraisonResponse::de)
                .toList();
    }

    @GetMapping("/{id}")
    public LivraisonResponse trouver(@PathVariable String id) {

        return LivraisonResponse.de(service.trouver(id));
    }

    @PutMapping("/{id}")
    public LivraisonResponse modifier(
            @PathVariable String id,
            @Valid @RequestBody LivraisonUpdateRequest r) {

        return LivraisonResponse.de(service.modifier(id, r));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(@PathVariable String id) {

        service.supprimer(id);
    }

    @PatchMapping("/{id}/statut")
    public LivraisonResponse changerStatut(
            @PathVariable String id,
            @Valid @RequestBody ChangementStatutRequest r) {

        return LivraisonResponse.de(
                service.changerStatut(
                        id,
                        r.nouveauStatut(),
                        r.commentaire()
                )
        );
    }

    @PostMapping("/{id}/confirmation")
    public LivraisonResponse confirmer(
            @PathVariable String id,
            @Valid @RequestBody ConfirmationRequest r) {

        return LivraisonResponse.de(
                service.confirmerReception(id, r.code())
        );
    }

    @DeleteMapping("/{id}/tentatives")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reinitialiserTentatives(@PathVariable String id) {

        service.reinitialiserTentatives(id);
    }

    @GetMapping("/{id}/suivi")
    public SuiviResponse suivi(@PathVariable String id) {

        Livraison l = service.trouver(id);

        return new SuiviResponse(
                l.getId(),
                l.getStatut(),
                l.getEvenements()
        );
    }

    @GetMapping("/{id}/itineraire")
    public Itineraire itineraire(@PathVariable String id) {

        return service.trouver(id).getItineraire();
    }

    @PostMapping("/{id}/incidents")
    public LivraisonResponse incident(
            @PathVariable String id,
            @Valid @RequestBody IncidentRequest r) {

        return LivraisonResponse.de(
                service.signalerIncident(id, r)
        );
    }

    @GetMapping("/{id}/code")
    public CodeResponse code(@PathVariable String id) {

        return new CodeResponse(
                id,
                service.codeConfirmation(id)
        );
    }
}