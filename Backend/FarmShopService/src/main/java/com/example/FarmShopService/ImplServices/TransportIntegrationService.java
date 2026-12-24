package com.example.FarmShopService.ImplServices;

import com.example.FarmShopService.client.TransportClient;

import com.example.FarmShopService.dto.SuiviCommandeResponse;
import com.example.FarmShopService.dto.TransportLivraisonResponse;
import com.example.FarmShopService.dto.TransportSuiviResponse;

import com.example.FarmShopService.entities.Commande;
import com.example.FarmShopService.repositories.CommandeRepository;

import feign.FeignException;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class TransportIntegrationService {

    private final TransportClient transportClient;

    private final CommandeRepository commandeRepository;

    // ==================== TRACK ORDER ====================

    public Optional<SuiviCommandeResponse> getSuiviCommande(
            Long commandeId
    ) {

        Commande commande = commandeRepository

                .findById(commandeId)

                .orElseThrow(() ->

                        new ResponseStatusException(

                                HttpStatus.NOT_FOUND,

                                "Order not found"

                        )

                );

        // ==================== DELIVERY MODE ====================

        String adresse = commande.getAdresseLivraison();

        if (adresse == null ||

                !adresse.trim()
                        .toUpperCase(Locale.ROOT)
                        .startsWith("DELIVER")) {

            return Optional.empty();

        }

        // ==================== SHARED USER IDENTIFIERS ====================

        Long clientId = commande.getClient().getAuthUserId();

        Long vendeurId = commande.getAgriculteur().getAuthUserId();

        if (clientId == null || vendeurId == null) {

            throw new ResponseStatusException(

                    HttpStatus.CONFLICT,

                    "User identity is not synchronized"

            );

        }

        try {

            // ==================== CALL TRANSPORT SERVICE ====================

            List<TransportLivraisonResponse> livraisons =

                    transportClient.getLivraisons(

                            clientId,

                            vendeurId

                    );

            // ==================== FIND ORDER DELIVERY ====================

            Optional<TransportLivraisonResponse> livraison =

                    livraisons.stream()

                            .filter(item ->

                                    Objects.equals(

                                            item.idCommande(),

                                            commandeId

                                    )

                            )

                            .filter(item ->

                                    Objects.equals(

                                            item.idClient(),

                                            clientId

                                    )

                            )

                            .filter(item ->

                                    Objects.equals(

                                            item.idVendeur(),

                                            vendeurId

                                    )

                            )

                            .findFirst();

            if (livraison.isEmpty()) {

                return Optional.empty();

            }

            TransportLivraisonResponse details =

                    livraison.get();

            // ==================== GET TRACKING HISTORY ====================

            TransportSuiviResponse suivi =

                    transportClient.getSuivi(

                            details.id()

                    );

            return Optional.of(

                    new SuiviCommandeResponse(

                            commandeId,

                            details,

                            suivi

                    )

            );

        } catch (FeignException exception) {

            throw new ResponseStatusException(

                    HttpStatus.SERVICE_UNAVAILABLE,

                    "TransportService is temporarily unavailable",

                    exception

            );

        }

    }

}