
package com.agrilink.transport_service.client;

import feign.FeignException;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import com.agrilink.transport_service.exception.ResourceNotFoundException;
import com.agrilink.transport_service.exception.ServiceUnavailableException;

@Component
@ConditionalOnProperty(
        name = "agrilink.stock.mock",
        havingValue = "false",
        matchIfMissing = true
)
public class FeignLotGateway implements LotGateway {

    private final StockClient client;

    public FeignLotGateway(StockClient client) {
        this.client = client;
    }

    @Override
    public LotDto trouverLot(Long idLot) {

        LotDto lot;

        try {
            lot = client.getLot(idLot);

        } catch (FeignException.NotFound e) {

            throw new ResourceNotFoundException(
                    "Lot introuvable : " + idLot
            );

        } catch (FeignException e) {

            throw new ServiceUnavailableException(
                    "Erreur de communication avec le service Stock : "
                            + e.status()
            );

        } catch (RuntimeException e) {

            throw new ServiceUnavailableException(
                    "Le service Stock est indisponible"
            );
        }

        if (lot == null
                || lot.adresseEntrepot() == null
                || lot.adresseEntrepot().isBlank()) {

            throw new ServiceUnavailableException(
                    "Réponse incomplète du service Stock (adresseEntrepot)"
            );
        }

        return lot;
    }
}
