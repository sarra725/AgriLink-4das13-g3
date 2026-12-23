package com.example.FarmShopService.controllers;

import com.example.FarmShopService.Interfservices.ICarteBancaireService;

import com.example.FarmShopService.dto.CarteBancaireRequest;
import com.example.FarmShopService.dto.CarteBancaireResponse;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/cartes")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:4200")
@PreAuthorize("denyAll()")
public class CarteBancaireController {

    private final ICarteBancaireService carteService;


    // =====================================================
    // 1. AJOUTER UNE CARTE BANCAIRE
    // CLIENT AUTHENTIFIE UNIQUEMENT
    // =====================================================

    @PostMapping
    @PreAuthorize("@shopAccess.client(#p0.clientId)")
    public ResponseEntity<CarteBancaireResponse> ajouterCarte(

            @Valid @RequestBody CarteBancaireRequest request

    ) {

        return ResponseEntity

                .status(HttpStatus.CREATED)

                .body(

                        carteService.ajouterCarte(request)

                );

    }


    // =====================================================
    // 2. CONSULTER UNE CARTE PAR ID
    // CLIENT PROPRIETAIRE UNIQUEMENT
    // =====================================================

    @GetMapping("/{idCarte}")
    @PreAuthorize("@shopAccess.cardOwner(#p0)")
    public ResponseEntity<CarteBancaireResponse> getCarteById(

            @PathVariable Long idCarte

    ) {

        return ResponseEntity.ok(

                carteService.getCarteById(idCarte)

        );

    }


    // =====================================================
    // 3. CONSULTER LES CARTES D'UN CLIENT
    // CLIENT CONCERNE UNIQUEMENT
    // =====================================================

    @GetMapping("/client/{clientId}")
    @PreAuthorize("@shopAccess.client(#p0)")
    public ResponseEntity<List<CarteBancaireResponse>>
    getCartesByClient(

            @PathVariable Long clientId

    ) {

        return ResponseEntity.ok(

                carteService.getCartesByClient(clientId)

        );

    }


    // =====================================================
    // 4. MODIFIER UNE CARTE BANCAIRE
    // CLIENT PROPRIETAIRE UNIQUEMENT
    // =====================================================

    @PutMapping("/{idCarte}")
    @PreAuthorize(
            "@shopAccess.cardOwner(#p0) and " +
                    "@shopAccess.client(#p1.clientId)"
    )
    public ResponseEntity<CarteBancaireResponse> modifierCarte(

            @PathVariable Long idCarte,

            @Valid @RequestBody CarteBancaireRequest request

    ) {

        return ResponseEntity.ok(

                carteService.modifierCarte(

                        idCarte,

                        request

                )

        );

    }


    // =====================================================
    // 5. SUPPRIMER UNE CARTE BANCAIRE
    // CLIENT PROPRIETAIRE UNIQUEMENT
    // =====================================================

    @DeleteMapping("/{idCarte}")
    @PreAuthorize("@shopAccess.cardOwner(#p0)")
    public ResponseEntity<Void> supprimerCarte(

            @PathVariable Long idCarte

    ) {

        carteService.supprimerCarte(idCarte);

        return ResponseEntity.noContent().build();

    }

}