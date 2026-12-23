package com.example.AuthService.security;

import com.example.AuthService.ImplServices.KeycloakService;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import jakarta.ws.rs.NotFoundException;

import lombok.RequiredArgsConstructor;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.HashSet;
import java.util.Set;
@Slf4j
@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter
        extends OncePerRequestFilter {

    private final JwtValidator jwtValidator;

    private final KeycloakService keycloakService;

    @Override
    protected boolean shouldNotFilter(
            HttpServletRequest request
    ) {

        String path = request.getServletPath();

        boolean register =
                "POST".equals(request.getMethod())
                        && "/api/auth/register".equals(path);

        boolean documentation =
                path.startsWith("/swagger-ui/")
                        || path.equals("/swagger-ui.html")
                        || path.equals("/v3/api-docs")
                        || path.startsWith("/v3/api-docs/");

        boolean health =
                path.equals("/actuator/health");

        return register || documentation || health;
    }

    @Override
    protected void doFilterInternal(

            HttpServletRequest request,

            HttpServletResponse response,

            FilterChain filterChain

    ) throws ServletException, IOException {

        String authorization =
                request.getHeader("Authorization");

        if (authorization == null ||
                !authorization.startsWith("Bearer ")) {

            writeError(
                    response,
                    401,
                    "Token JWT obligatoire"
            );

            return;
        }

        String token = authorization.substring(7);

        AuthenticatedUser user;

        try {

            user = jwtValidator.validate(token);

            log.info("JWT successfully validated");

        } catch (Exception exception) {

            log.error(
                    "JWT validation failed. Exception type: {}",
                    exception.getClass().getSimpleName()
            );

            writeError(
                    response,
                    401,
                    "Token JWT invalide ou expire"
            );

            return;
        }

        try {

            if (!keycloakService.isEnabled(
                    user.keycloakId()
            )) {

                writeError(
                        response,
                        403,
                        "Compte desactive"
                );

                return;
            }

            Set<String> currentRoles =
                    new HashSet<>(
                            keycloakService.getRoles(
                                    user.keycloakId()
                            )
                    );

            currentRoles.retainAll(user.roles());

            user = new AuthenticatedUser(
                    user.keycloakId(),
                    user.email(),
                    Set.copyOf(currentRoles)
            );

        } catch (NotFoundException exception) {

            writeError(
                    response,
                    401,
                    "Utilisateur introuvable"
            );

            return;

        } catch (Exception exception) {

            writeError(
                    response,
                    503,
                    "Keycloak indisponible"
            );

            return;
        }

        request.setAttribute(
                "authenticatedUser",
                user
        );

        filterChain.doFilter(request, response);
    }

    private void writeError(

            HttpServletResponse response,

            int status,

            String message

    ) throws IOException {

        response.setStatus(status);

        response.setContentType(
                "application/json;charset=UTF-8"
        );

        if (status == 401) {

            response.setHeader(
                    "WWW-Authenticate",
                    "Bearer"
            );
        }

        response.getWriter().write(
                "{\"message\":\"" + message + "\"}"
        );
    }
}