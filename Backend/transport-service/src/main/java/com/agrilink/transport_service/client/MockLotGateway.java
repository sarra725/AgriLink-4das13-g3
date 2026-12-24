package com.agrilink.transport_service.client;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** Simulation pour développer seul, sans le microservice Exploitation. */
@Component
@ConditionalOnProperty(name = "agrilink.stock.mock", havingValue = "true")
public class MockLotGateway implements LotGateway {

    @Override
    public LotDto trouverLot(Long idLot) {
        return new LotDto(idLot, "LOT-TEST", "TOMATE", 1000.0,
                "Entrepôt AgriLink, Béja");
    }
}