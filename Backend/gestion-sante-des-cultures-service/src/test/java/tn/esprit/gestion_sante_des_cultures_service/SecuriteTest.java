package tn.esprit.gestion_sante_des_cultures_service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Les règles de SecurityConfig : 401 sans token, 403 avec le mauvais rôle. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(FauxServicesConfig.class)
class SecuriteTest {

    @Autowired
    MockMvc mvc;

    @Test
    void sansToken_administration_renvoie401() throws Exception {
        mvc.perform(get("/api/admin/plants")).andExpect(status().isUnauthorized());
    }

    @Test
    void sansToken_historique_renvoie401() throws Exception {
        mvc.perform(get("/api/diagnoses/history").param("userId", "1")).andExpect(status().isUnauthorized());
    }

    @Test
    void sansToken_plantesActives_estPublic() throws Exception {
        mvc.perform(get("/api/plants")).andExpect(status().isOk());
    }

    @Test
    void agriculteur_administration_renvoie403() throws Exception {
        mvc.perform(get("/api/admin/plants").with(jwt().authorities(new SimpleGrantedAuthority("ROLE_AGRICULTEUR"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void agriculteur_historique_ok() throws Exception {
        mvc.perform(get("/api/diagnoses/history").param("userId", "1")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_AGRICULTEUR"))))
                .andExpect(status().isOk());
    }

    @Test
    void admin_administration_ok() throws Exception {
        mvc.perform(get("/api/admin/plants").with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
                .andExpect(status().isOk());
    }
}
