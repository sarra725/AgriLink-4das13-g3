package com.example.FarmShopService.Security;

import com.example.FarmShopService.entities.User;
import com.example.FarmShopService.ImplServices.FarmShopIdentityService;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import lombok.RequiredArgsConstructor;

import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;

import org.springframework.security.authentication
        .UsernamePasswordAuthenticationToken;

import org.springframework.security.core.authority
        .SimpleGrantedAuthority;

import org.springframework.security.core.context
        .SecurityContext;

import org.springframework.security.core.context
        .SecurityContextHolder;

import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.List;
@Slf4j
@RequiredArgsConstructor
public class FarmShopAuthenticationFilter
        extends OncePerRequestFilter {

    private final FarmShopIdentityService identityService;

    @Override
    protected boolean shouldNotFilter(
            HttpServletRequest request
    ) {

        return "OPTIONS".equals(request.getMethod()) ||

                !request.getServletPath()
                        .startsWith("/api/");
    }

    @Override
    protected void doFilterInternal(

            HttpServletRequest request,

            HttpServletResponse response,

            FilterChain filterChain

    ) throws ServletException, IOException {

        String authorization =
                request.getHeader("Authorization");

        User user;

        try {

            user = identityService.resolveUser(
                    authorization
            );

        } catch (ResponseStatusException exception) {

            SecurityContextHolder.clearContext();

            // Temporary diagnostic logging.
            log.error(
                    "FarmShop authentication failed - HTTP status: {}",
                    exception.getStatusCode().value()
            );

            // Keep the public error message generic.
            response.setStatus(
                    exception.getStatusCode().value()
            );

            response.setContentType("application/json");

            response.setCharacterEncoding("UTF-8");

            response.getWriter().write(
                    "{\"message\":\"Authentication or account access failed\"}"
            );

            return;


        } catch (DataIntegrityViolationException exception) {

            response.setStatus(409);

            response.setContentType("application/json");

            response.getWriter().write(
                    "{\"message\":\"Account synchronization conflict\"}"
            );

            return;
        }

        UsernamePasswordAuthenticationToken authentication =

                UsernamePasswordAuthenticationToken.authenticated(

                        user,

                        null,

                        List.of(

                                new SimpleGrantedAuthority(

                                        "ROLE_" +
                                                user.getRole().name()

                                )
                        )
                );

        SecurityContext context =
                SecurityContextHolder.createEmptyContext();

        context.setAuthentication(authentication);

        SecurityContextHolder.setContext(context);

        filterChain.doFilter(request, response);
    }
}