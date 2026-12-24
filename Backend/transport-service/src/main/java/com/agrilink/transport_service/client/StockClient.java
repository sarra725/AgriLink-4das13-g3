package com.agrilink.transport_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

// COMMUNICATION SYNCHRONE : Transport appelle Exploitation
@FeignClient(name = "exploitation-service")   // nom du service dans Eureka
public interface StockClient {

    @GetMapping("/api/lots/{idLot}")          // endpoint d'Exploitation
    LotDto getLot(@PathVariable("idLot") Long idLot);
}