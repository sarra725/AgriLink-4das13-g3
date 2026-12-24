package com.agrilink.transport_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "farmshopservice")
public interface MarcheClient {

    @GetMapping("/interne/commandes/{id}")
    CommandeDto getCommande(@PathVariable("id") Long id);
}