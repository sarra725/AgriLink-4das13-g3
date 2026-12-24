package com.example.FarmShopService.client;

import com.example.FarmShopService.dto.TransportLivraisonResponse;
import com.example.FarmShopService.dto.TransportSuiviResponse;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.List;

@FeignClient(name = "transport-service")
public interface TransportClient {

    // ==================== DELIVERY LIST ====================

    @GetMapping("/livraisons")
    List<TransportLivraisonResponse> getLivraisons(

            @RequestParam("idClient")
            Long idClient,

            @RequestParam("idVendeur")
            Long idVendeur

    );

    // ==================== DELIVERY DETAILS ====================

    @GetMapping("/livraisons/{id}")
    TransportLivraisonResponse getLivraisonById(

            @PathVariable("id")
            String id

    );

    // ==================== DELIVERY TRACKING ====================

    @GetMapping("/livraisons/{id}/suivi")
    TransportSuiviResponse getSuivi(

            @PathVariable("id")
            String id

    );

}
