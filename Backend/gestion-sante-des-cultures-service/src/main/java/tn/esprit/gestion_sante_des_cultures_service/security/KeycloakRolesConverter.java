package tn.esprit.gestion_sante_des_cultures_service.security;

import org.springframework.core.convert.converter.Converter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;

/**
 * Keycloak met les rôles du realm dans le claim "realm_access.roles".
 * On les transforme en ROLE_ADMIN, ROLE_AGRICULTEUR... pour hasRole().
 * (Même classe que dans exploitation-service.)
 */
public class KeycloakRolesConverter implements Converter<Jwt, Collection<GrantedAuthority>> {

    @Override
    public Collection<GrantedAuthority> convert(Jwt jwt) {
        List<GrantedAuthority> autorisations = new ArrayList<>();
        Map<String, Object> realmAccess = jwt.getClaimAsMap("realm_access");
        if (realmAccess == null || !(realmAccess.get("roles") instanceof Collection<?> roles)) {
            return autorisations;
        }
        for (Object role : roles) {
            autorisations.add(new SimpleGrantedAuthority("ROLE_" + role.toString().toUpperCase()));
        }
        return autorisations;
    }
}
