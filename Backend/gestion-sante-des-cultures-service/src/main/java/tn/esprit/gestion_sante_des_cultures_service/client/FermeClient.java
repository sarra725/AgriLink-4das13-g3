package tn.esprit.gestion_sante_des_cultures_service.client;

import feign.FeignException;
import feign.codec.DecodeException;
import org.springframework.stereotype.Component;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.AccesRefuseException;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.ReponseIllisibleException;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.ResourceNotFoundException;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.ServiceIndisponibleException;
import tn.esprit.gestion_sante_des_cultures_service.dto.FermeResume;

import java.util.List;

/**
 * Lien avec exploitation-service (appel synchrone avec OpenFeign) pour les fermes.
 * On ne garde que farmId dans notre base : on vérifie que la ferme existe et qu'elle appartient à l'agriculteur.
 */
@Component
public class FermeClient {

    private final ExploitationApi exploitationApi;

    public FermeClient(ExploitationApi exploitationApi) {
        this.exploitationApi = exploitationApi;
    }

    /** Les seuls champs qui nous intéressent dans la réponse d'exploitation-service. */
    public record Ferme(Long id, Long idAgriculteur) {
    }

    public void verifierFerme(Long farmId, Long userId) {
        Ferme ferme;
        try {
            ferme = exploitationApi.ferme(farmId);
        } catch (FeignException.NotFound e) {
            throw ResourceNotFoundException.of("Ferme", farmId);
        } catch (DecodeException e) {
            // DecodeException est une FeignException : elle doit être attrapée avant
            throw new ReponseIllisibleException("Réponse illisible de exploitation-service");
        } catch (FeignException e) {
            throw new ServiceIndisponibleException("exploitation-service ne répond pas : impossible de vérifier la ferme");
        }
        if (ferme == null || !userId.equals(ferme.idAgriculteur())) {
            throw new AccesRefuseException("La ferme " + farmId + " n'appartient pas à l'agriculteur " + userId);
        }
    }

    /** Les fermes d'un agriculteur, pour la liste déroulante de la page. */
    public List<FermeResume> fermesDeLAgriculteur(Long idAgriculteur) {
        try {
            return exploitationApi.fermesDeLAgriculteur(idAgriculteur);
        } catch (DecodeException e) {
            // DecodeException est une FeignException : elle doit être attrapée avant
            throw new ReponseIllisibleException("Réponse illisible de exploitation-service");
        } catch (FeignException e) {
            throw new ServiceIndisponibleException("exploitation-service ne répond pas : impossible de lire les fermes");
        }
    }
}
