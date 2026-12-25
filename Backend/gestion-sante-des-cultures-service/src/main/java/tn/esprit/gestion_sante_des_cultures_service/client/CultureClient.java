package tn.esprit.gestion_sante_des_cultures_service.client;

import feign.FeignException;
import feign.codec.DecodeException;
import org.springframework.stereotype.Component;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.AccesRefuseException;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.ConflictException;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.ReponseIllisibleException;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.ResourceNotFoundException;
import tn.esprit.gestion_sante_des_cultures_service.common.exception.ServiceIndisponibleException;
import tn.esprit.gestion_sante_des_cultures_service.dto.CultureResume;

import java.util.List;

/**
 * Lien avec exploitation-service (appel synchrone avec OpenFeign) pour la culture malade.
 * On ne garde que cultureId dans notre base : on vérifie que la culture existe,
 * qu'elle est dans la ferme du diagnostic et qu'elle n'est pas déjà récoltée.
 */
@Component
public class CultureClient {

    private final ExploitationApi exploitationApi;

    public CultureClient(ExploitationApi exploitationApi) {
        this.exploitationApi = exploitationApi;
    }

    /** Les seuls champs qui nous intéressent dans la réponse GET /api/cultures/{id}. */
    public record Culture(Long id, Long idFerme, String statut) {
    }

    public void verifierCulture(Long cultureId, Long farmId) {
        Culture culture;
        try {
            culture = exploitationApi.culture(cultureId);
        } catch (FeignException.NotFound e) {
            throw ResourceNotFoundException.of("Culture", cultureId);
        } catch (DecodeException e) {
            // DecodeException est une FeignException : elle doit être attrapée avant
            throw new ReponseIllisibleException("Réponse illisible de exploitation-service");
        } catch (FeignException e) {
            throw new ServiceIndisponibleException("exploitation-service ne répond pas : impossible de vérifier la culture");
        }
        if (culture == null || !farmId.equals(culture.idFerme())) {
            throw new AccesRefuseException("La culture " + cultureId + " n'est pas dans la ferme " + farmId);
        }
        if ("RECOLTEE".equals(culture.statut())) {
            throw new ConflictException("La culture " + cultureId + " est déjà récoltée");
        }
    }

    /** Les cultures d'une ferme, pour la liste déroulante de la page. */
    public List<CultureResume> culturesDeLaFerme(Long idFerme) {
        try {
            return exploitationApi.culturesDeLaFerme(idFerme);
        } catch (DecodeException e) {
            // DecodeException est une FeignException : elle doit être attrapée avant
            throw new ReponseIllisibleException("Réponse illisible de exploitation-service");
        } catch (FeignException e) {
            throw new ServiceIndisponibleException("exploitation-service ne répond pas : impossible de lire les cultures");
        }
    }
}
