package com.example.FarmShopService.controllers;

import com.example.FarmShopService.Interfservices.IOffreProduitService;
import com.example.FarmShopService.ImplServices.ProductImageService;

import com.example.FarmShopService.dto.OffreProduitRequest;
import com.example.FarmShopService.dto.OffreProduitResponse;

import com.example.FarmShopService.enumeration.CategorieProduit;
import com.example.FarmShopService.enumeration.StatutOffre;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.MediaType;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/offres")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:4200")
@PreAuthorize("denyAll()")
public class OffreProduitController {

    private final IOffreProduitService offreProduitService;

    private final ProductImageService productImageService;


    // =====================================================
    // 1. PUBLIER UNE OFFRE
    // AGRICULTEUR AUTHENTIFIE UNIQUEMENT
    // =====================================================

    @PostMapping
    @PreAuthorize("@shopAccess.farmer(#p0.agriculteurId)")
    public ResponseEntity<OffreProduitResponse> publierOffre(

            @Valid @RequestBody OffreProduitRequest request

    ) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(
                        offreProduitService.publierOffre(request)
                );
    }


    // =====================================================
    // 2. CONSULTER TOUTES LES OFFRES
    // CLIENT UNIQUEMENT
    // =====================================================

    @GetMapping
    @PreAuthorize("hasRole('CLIENT')")
    public ResponseEntity<List<OffreProduitResponse>>
    getAllOffres() {

        return ResponseEntity.ok(

                offreProduitService.getAllOffres()

        );
    }


    // =====================================================
    // 3. CONSULTER UNE OFFRE PAR ID
    // CLIENT OU AGRICULTEUR PROPRIETAIRE
    // =====================================================

    @GetMapping("/{id}")
    @PreAuthorize("@shopAccess.offerRead(#p0)")
    public ResponseEntity<OffreProduitResponse> getOffreById(

            @PathVariable Long id

    ) {

        return ResponseEntity.ok(

                offreProduitService.getOffreById(id)

        );
    }


    // =====================================================
    // 4. MODIFIER UNE OFFRE
    // AGRICULTEUR PROPRIETAIRE UNIQUEMENT
    // =====================================================

    @PutMapping("/{id}")
    @PreAuthorize(
            "@shopAccess.offerOwner(#p0) and " +
                    "@shopAccess.farmer(#p1.agriculteurId)"
    )
    public ResponseEntity<OffreProduitResponse> modifierOffre(

            @PathVariable Long id,

            @Valid @RequestBody OffreProduitRequest request

    ) {

        return ResponseEntity.ok(

                offreProduitService.modifierOffre(

                        id,

                        request

                )

        );
    }


    // =====================================================
    // 5. SUPPRIMER UNE OFFRE
    // AGRICULTEUR PROPRIETAIRE UNIQUEMENT
    // =====================================================

    @DeleteMapping("/{idOffre}")
    @PreAuthorize(
            "@shopAccess.offerOwner(#p0) and " +
                    "@shopAccess.farmer(#p1)"
    )
    public ResponseEntity<Void> supprimerOffre(

            @PathVariable Long idOffre,

            @RequestParam Long agriculteurId

    ) {

        offreProduitService.supprimerOffre(

                idOffre,

                agriculteurId

        );

        return ResponseEntity.noContent().build();
    }


    // =====================================================
    // 6. DESACTIVER UNE OFFRE
    // AGRICULTEUR PROPRIETAIRE UNIQUEMENT
    // =====================================================

    @PatchMapping("/{idOffre}/desactiver")
    @PreAuthorize(
            "@shopAccess.offerOwner(#p0) and " +
                    "@shopAccess.farmer(#p1)"
    )
    public ResponseEntity<OffreProduitResponse> desactiverOffre(

            @PathVariable Long idOffre,

            @RequestParam Long agriculteurId

    ) {

        return ResponseEntity.ok(

                offreProduitService.desactiverOffre(

                        idOffre,

                        agriculteurId

                )

        );
    }


    // =====================================================
    // 7. ACTIVER UNE OFFRE
    // AGRICULTEUR PROPRIETAIRE UNIQUEMENT
    // =====================================================

    @PatchMapping("/{idOffre}/activer")
    @PreAuthorize(
            "@shopAccess.offerOwner(#p0) and " +
                    "@shopAccess.farmer(#p1)"
    )
    public ResponseEntity<OffreProduitResponse> activerOffre(

            @PathVariable Long idOffre,

            @RequestParam Long agriculteurId

    ) {

        return ResponseEntity.ok(

                offreProduitService.activerOffre(

                        idOffre,

                        agriculteurId

                )

        );
    }


    // =====================================================
    // 8. CONSULTER LES OFFRES D'UN AGRICULTEUR
    // AGRICULTEUR CONCERNE UNIQUEMENT
    // =====================================================

    @GetMapping("/agriculteur/{agriculteurId}")
    @PreAuthorize("@shopAccess.farmer(#p0)")
    public ResponseEntity<List<OffreProduitResponse>>
    getOffresByAgriculteur(

            @PathVariable Long agriculteurId

    ) {

        return ResponseEntity.ok(

                offreProduitService.getOffresByAgriculteur(

                        agriculteurId

                )

        );
    }


    // =====================================================
    // 9. CONSULTER LES OFFRES PAR CATEGORIE
    // CLIENT UNIQUEMENT
    // =====================================================

    @GetMapping("/categorie/{categorie}")
    @PreAuthorize("hasRole('CLIENT')")
    public ResponseEntity<List<OffreProduitResponse>>
    getOffresByCategorie(

            @PathVariable CategorieProduit categorie

    ) {

        return ResponseEntity.ok(

                offreProduitService.getOffresByCategorie(

                        categorie

                )

        );
    }


    // =====================================================
    // 10. CONSULTER LES OFFRES PAR STATUT
    // CLIENT UNIQUEMENT
    // =====================================================

    @GetMapping("/statut/{statut}")
    @PreAuthorize("hasRole('CLIENT')")
    public ResponseEntity<List<OffreProduitResponse>>
    getOffresByStatut(

            @PathVariable StatutOffre statut

    ) {

        return ResponseEntity.ok(

                offreProduitService.getOffresByStatut(statut)

        );
    }


    // =====================================================
    // 11. RECHERCHER DES OFFRES
    // CLIENT UNIQUEMENT
    // =====================================================

    @GetMapping("/recherche")
    @PreAuthorize("hasRole('CLIENT')")
    public ResponseEntity<List<OffreProduitResponse>>
    rechercherOffres(

            @RequestParam String motCle

    ) {

        return ResponseEntity.ok(

                offreProduitService.rechercherOffres(motCle)

        );
    }


    // =====================================================
    // 12. CONSULTER LES OFFRES DISPONIBLES
    // CLIENT UNIQUEMENT
    // =====================================================

    @GetMapping("/disponibles")
    @PreAuthorize("hasRole('CLIENT')")
    public ResponseEntity<List<OffreProduitResponse>>
    getOffresDisponibles() {

        return ResponseEntity.ok(

                offreProduitService.getOffresDisponibles()

        );
    }


    // =====================================================
    // 13. OFFRES DISPONIBLES PAR CATEGORIE
    // CLIENT UNIQUEMENT
    // =====================================================

    @GetMapping("/disponibles/categorie/{categorie}")
    @PreAuthorize("hasRole('CLIENT')")
    public ResponseEntity<List<OffreProduitResponse>>
    getOffresDisponiblesByCategorie(

            @PathVariable CategorieProduit categorie

    ) {

        return ResponseEntity.ok(

                offreProduitService
                        .getOffresDisponiblesByCategorie(
                                categorie
                        )

        );
    }


    // =====================================================
    // 14. TRIER LES OFFRES
    // CLIENT UNIQUEMENT
    // =====================================================

    @GetMapping("/tri")
    @PreAuthorize("hasRole('CLIENT')")
    public ResponseEntity<List<OffreProduitResponse>>
    trierOffres(

            @RequestParam(defaultValue = "newest") String sort

    ) {

        return ResponseEntity.ok(

                offreProduitService.trierOffres(sort)

        );
    }


    // =====================================================
    // 15. MODIFIER LE STOCK
    // AGRICULTEUR PROPRIETAIRE UNIQUEMENT
    // =====================================================

    @PatchMapping("/{idOffre}/stock")
    @PreAuthorize(
            "@shopAccess.offerOwner(#p0) and " +
                    "@shopAccess.farmer(#p1)"
    )
    public ResponseEntity<OffreProduitResponse> modifierStock(

            @PathVariable Long idOffre,

            @RequestParam Long agriculteurId,

            @RequestParam Double quantite

    ) {

        return ResponseEntity.ok(

                offreProduitService.modifierStock(

                        idOffre,

                        agriculteurId,

                        quantite

                )

        );
    }


    // =====================================================
    // 16. UPLOAD IMAGE
    // AGRICULTEUR UNIQUEMENT
    // =====================================================

    @PostMapping(

            value = "/upload-image",

            consumes = MediaType.MULTIPART_FORM_DATA_VALUE

    )
    @PreAuthorize("hasRole('AGRICULTEUR')")
    public ResponseEntity<Map<String, String>> uploadImage(

            @RequestParam("file") MultipartFile file

    ) {

        String imageUrl =

                productImageService.uploadImage(file);

        return ResponseEntity.ok(

                Map.of("imageUrl", imageUrl)

        );
    }
}