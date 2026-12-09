package com.ayutrack;

import com.ayutrack.config.SyntheticDataBootstrapService;
import com.ayutrack.user.Role;
import com.ayutrack.user.RoleName;
import com.ayutrack.user.RoleRepository;
import com.ayutrack.user.User;
import com.ayutrack.user.UserRepository;
import com.ayutrack.user.UserStatus;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Set;

import static org.hamcrest.Matchers.greaterThan;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:ayutrack_seed_test;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
        "app.seed.synthetic-on-empty=true",
        "app.seed.limit-trials=5",
        "app.seed.limit-participants=50"
})
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class SyntheticDataBootstrapTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private SyntheticDataBootstrapService bootstrapService;

    @Test
    void syntheticDataBootstrapPopulatesAllCtmsModulesAndIsIdempotent() throws Exception {
        if (!userRepository.existsByUsername("seed_admin")) {
            Role role = roleRepository.findByName(RoleName.ADMIN).orElseThrow();
            User u = new User();
            u.setUsername("seed_admin");
            u.setEmail("seed_admin@ayutrack.test");
            u.setFullName("Seed Test Admin");
            u.setPasswordHash(passwordEncoder.encode("SeedAdminPass123!"));
            u.setStatus(UserStatus.ACTIVE);
            u.setEnabled(true);
            u.setRoles(Set.of(role));
            userRepository.save(u);
        }

        MvcResult loginRes = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"seed_admin\",\"password\":\"SeedAdminPass123!\"}"))
                .andExpect(status().isOk())
                .andReturn();

        String token = objectMapper.readTree(loginRes.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();

        // Calling seedIfEmpty again must be a no-op
        bootstrapService.seedIfEmpty();

        // Clinical trials
        mockMvc.perform(get("/api/trials?page=0&size=20")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(5));

        // Research sites
        mockMvc.perform(get("/api/sites?page=0&size=20")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements", greaterThan(0)));

        // Participants
        mockMvc.perform(get("/api/participants?page=0&size=20")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements", greaterThan(0)));

        // Visits
        mockMvc.perform(get("/api/visits?page=0&size=20")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements", greaterThan(0)));

        // Pharmacovigilance: Adverse events & causality assessments
        mockMvc.perform(get("/api/adverse-events?page=0&size=20")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements", greaterThan(0)));

        mockMvc.perform(get("/api/causality-assessments?page=0&size=20")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements", greaterThan(0)));

        // Products & audit logs
        mockMvc.perform(get("/api/products?page=0&size=20")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements", greaterThan(0)));

        mockMvc.perform(get("/api/audit-logs?page=0&size=20")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements", greaterThan(0)));
    }
}
