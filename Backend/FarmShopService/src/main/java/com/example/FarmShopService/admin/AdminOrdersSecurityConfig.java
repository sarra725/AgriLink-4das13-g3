package com.example.FarmShopService.admin;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Duration;
import java.util.List;

/**
 * Isolated chain: only the new read-only admin endpoint.
 * AuthService authenticates the token and checks the current ADMIN role.
 * No local FarmShop admin user or new database table is required.
 */
@Configuration
public class AdminOrdersSecurityConfig {

    @Bean
    @Order(1)
    public SecurityFilterChain adminOrdersChain(HttpSecurity http,
            @Value("${agrilink.auth.base-url}") String authBaseUrl) throws Exception {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(3));
        factory.setReadTimeout(Duration.ofSeconds(5));
        RestClient auth = RestClient.builder().baseUrl(authBaseUrl)
                .requestFactory(factory).build();

        return http.securityMatcher("/api/admin/commandes")
                .csrf(AbstractHttpConfigurer::disable)
                .cors(Customizer.withDefaults())
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(a -> a
                        .requestMatchers(HttpMethod.OPTIONS, "/api/admin/commandes").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/admin/commandes").hasRole("ADMIN")
                        .anyRequest().denyAll())
                .exceptionHandling(e -> e
                        .authenticationEntryPoint((req, res, ex) -> fail(res, 401, "Authentication required"))
                        .accessDeniedHandler((req, res, ex) -> fail(res, 403, "Admin access required")))
                .addFilterBefore(new AdminTokenFilter(auth), UsernamePasswordAuthenticationFilter.class)
                .build();
    }

    private static final class AdminTokenFilter extends OncePerRequestFilter {
        private final RestClient auth;

        private AdminTokenFilter(RestClient auth) { this.auth = auth; }

        @Override
        protected boolean shouldNotFilter(HttpServletRequest request) {
            return !"GET".equals(request.getMethod());
        }

        @Override
        protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                FilterChain chain) throws ServletException, IOException {
            String bearer = request.getHeader("Authorization");
            if (bearer == null || !bearer.startsWith("Bearer ") || bearer.length() <= 7) {
                fail(response, 401, "Authentication required");
                return;
            }

            try {
                // This existing AuthService endpoint explicitly requires ADMIN,
                // validates the JWT and verifies that the account is enabled.
                var result = auth.get().uri("/api/auth/users/statistiques")
                        .header("Authorization", bearer).retrieve().toBodilessEntity();
                if (!result.getStatusCode().is2xxSuccessful()) {
                    fail(response, 503, "AuthService verification failed");
                    return;
                }
            } catch (RestClientResponseException e) {
                int code = e.getStatusCode().value();
                if (code == 401 || code == 403) {
                    fail(response, code, code == 401 ? "Invalid session" : "Admin access required");
                } else {
                    fail(response, 503, "AuthService unavailable");
                }
                return;
            } catch (RestClientException e) {
                fail(response, 503, "AuthService unavailable");
                return;
            }

            var context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(
                    "verified-admin", null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));
            SecurityContextHolder.setContext(context);
            chain.doFilter(request, response);
        }
    }

    private static void fail(HttpServletResponse response, int status, String message) throws IOException {
        SecurityContextHolder.clearContext();
        response.setStatus(status);
        response.setContentType("application/json;charset=UTF-8");
        if (status == 401) response.setHeader("WWW-Authenticate", "Bearer");
        response.getWriter().write("{\"message\":\"" + message + "\"}");
    }
}
