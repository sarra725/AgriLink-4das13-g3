package com.agrilink.transport_service.client;

import com.agrilink.transport_service.exception.ResourceNotFoundException;
import com.agrilink.transport_service.exception.ServiceUnavailableException;
import feign.FeignException;
import org.springframework.stereotype.Component;

/** Appelle le Marché et transforme les erreurs en messages clairs. */
@Component
public class CommandeGateway {

    private final MarcheClient client;

    public CommandeGateway(MarcheClient client) {
        this.client = client;
    }

    public CommandeDto trouverCommande(Long idCommande) {
        try {
            return client.getCommande(idCommande);
        } catch (FeignException.NotFound e) {
            throw new ResourceNotFoundException("Commande introuvable : " + idCommande);
        } catch (RuntimeException e) {
            throw new ServiceUnavailableException("Le service Marché est indisponible");
        }
    }
}