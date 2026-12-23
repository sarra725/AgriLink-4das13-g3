package com.example.FarmShopService.controllers;

import com.example.FarmShopService.Interfservices.IPaymentService;

import com.example.FarmShopService.dto.PaymentRequest;
import com.example.FarmShopService.dto.PaymentResponse;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:4200")
@PreAuthorize("denyAll()")
public class PaymentController {

    private final IPaymentService paymentService;


    // =====================================================
    // 1. EFFECTUER UN PAIEMENT
    // CLIENT AUTHENTIFIE UNIQUEMENT
    // =====================================================

    @PostMapping
    @PreAuthorize("@shopAccess.client(#p0.clientId)")
    public ResponseEntity<PaymentResponse> effectuerPayment(

            @Valid @RequestBody PaymentRequest request

    ) {

        return ResponseEntity

                .status(HttpStatus.CREATED)

                .body(

                        paymentService.effectuerPayment(request)

                );

    }


    // =====================================================
    // 2. CONSULTER UN PAIEMENT PAR ID
    // CLIENT OU AGRICULTEUR CONCERNE
    // =====================================================

    @GetMapping("/{id}")
    @PreAuthorize("@shopAccess.self(#p1)")
    public ResponseEntity<PaymentResponse> getPaymentById(

            @PathVariable Long id,

            @RequestParam Long userId

    ) {

        return ResponseEntity.ok(

                paymentService.getPaymentById(

                        id,

                        userId

                )

        );

    }


    // =====================================================
    // 3. CONSULTER LE PAIEMENT D'UNE COMMANDE
    // CLIENT OU AGRICULTEUR CONCERNE
    // =====================================================

    @GetMapping("/commande/{commandeId}")
    @PreAuthorize(
            "@shopAccess.orderRead(#p0) and " +
                    "@shopAccess.self(#p1)"
    )
    public ResponseEntity<PaymentResponse> getPaymentByCommande(

            @PathVariable Long commandeId,

            @RequestParam Long userId

    ) {

        return ResponseEntity.ok(

                paymentService.getPaymentByCommande(

                        commandeId,

                        userId

                )

        );

    }


    // =====================================================
    // 4. CONSULTER LES PAIEMENTS D'UN CLIENT
    // CLIENT CONCERNE UNIQUEMENT
    // =====================================================

    @GetMapping("/client/{clientId}")
    @PreAuthorize("@shopAccess.client(#p0)")
    public ResponseEntity<List<PaymentResponse>>
    getPaymentsByClient(

            @PathVariable Long clientId

    ) {

        return ResponseEntity.ok(

                paymentService.getPaymentsByClient(clientId)

        );

    }


    // =====================================================
    // 5. CONSULTER LES PAIEMENTS D'UN AGRICULTEUR
    // AGRICULTEUR CONCERNE UNIQUEMENT
    // =====================================================

    @GetMapping("/agriculteur/{agriculteurId}")
    @PreAuthorize("@shopAccess.farmer(#p0)")
    public ResponseEntity<List<PaymentResponse>>
    getPaymentsByAgriculteur(

            @PathVariable Long agriculteurId

    ) {

        return ResponseEntity.ok(

                paymentService.getPaymentsByAgriculteur(

                        agriculteurId

                )

        );

    }


    // =====================================================
    // 6. MODIFIER UN PAIEMENT
    // CLIENT PROPRIETAIRE UNIQUEMENT
    // =====================================================

    @PutMapping("/{id}")
    @PreAuthorize("@shopAccess.client(#p1.clientId)")
    public ResponseEntity<PaymentResponse> modifierPayment(

            @PathVariable Long id,

            @Valid @RequestBody PaymentRequest request

    ) {

        return ResponseEntity.ok(

                paymentService.modifierPayment(

                        id,

                        request

                )

        );

    }


    // =====================================================
    // 7. ANNULER UN PAIEMENT
    // CLIENT PROPRIETAIRE UNIQUEMENT
    // =====================================================

    @PatchMapping("/{id}/annuler")
    @PreAuthorize("@shopAccess.client(#p1)")
    public ResponseEntity<PaymentResponse> annulerPayment(

            @PathVariable Long id,

            @RequestParam Long clientId

    ) {

        return ResponseEntity.ok(

                paymentService.annulerPayment(

                        id,

                        clientId

                )

        );

    }


    // =====================================================
    // 8. VALIDER UN PAIEMENT
    // AGRICULTEUR CONCERNE UNIQUEMENT
    // =====================================================

    @PatchMapping("/{id}/valider")
    @PreAuthorize("@shopAccess.farmer(#p1)")
    public ResponseEntity<PaymentResponse> validerPayment(

            @PathVariable Long id,

            @RequestParam Long agriculteurId

    ) {

        return ResponseEntity.ok(

                paymentService.validerPayment(

                        id,

                        agriculteurId

                )

        );

    }


    // =====================================================
    // 9. SUPPRIMER UN PAIEMENT
    // CLIENT PROPRIETAIRE UNIQUEMENT
    // SELON LES CONDITIONS DU SERVICE METIER
    // =====================================================

    @DeleteMapping("/{id}")
    @PreAuthorize("@shopAccess.client(#p1)")
    public ResponseEntity<Void> supprimerPayment(

            @PathVariable Long id,

            @RequestParam Long clientId

    ) {

        paymentService.supprimerPayment(

                id,

                clientId

        );

        return ResponseEntity.noContent().build();

    }

}