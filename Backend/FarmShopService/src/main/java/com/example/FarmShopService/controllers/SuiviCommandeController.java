package com.example.FarmShopService.controllers;

import com.example.FarmShopService.ImplServices.TransportIntegrationService;

import com.example.FarmShopService.dto.SuiviCommandeResponse;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/commandes")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:4200")
@PreAuthorize("denyAll()")
public class SuiviCommandeController {

    private final TransportIntegrationService transportService;

    // ==================== ORDER TRACKING ====================

    @GetMapping("/{id}/suivi-livraison")
    @PreAuthorize("@shopAccess.orderRead(#p0)")
    public ResponseEntity<SuiviCommandeResponse> getSuiviLivraison(

            @PathVariable("id") Long id

    ) {

        return transportService.getSuiviCommande(id)

                .map(ResponseEntity::ok)

                .orElseGet(() ->

                        ResponseEntity.noContent().build()

                );

    }

}
