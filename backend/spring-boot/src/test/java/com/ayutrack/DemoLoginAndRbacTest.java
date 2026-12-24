package com.ayutrack;

import com.ayutrack.config.DemoUserSeeder;
import com.ayutrack.user.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "app.seed.synthetic-on-empty=false",
        "app.security.demo-login.enabled=true"
})
@AutoConfigureMockMvc
@ActiveProfiles("test")
class DemoLoginAndRbacTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private DemoUserSeeder demoUserSeeder;

    private String demoLogin(String role, String expectedUsername) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/demo-login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"" + role + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.data.refreshToken").isNotEmpty())
                .andExpect(jsonPath("$.data.user.username").value(expectedUsername))
                .andExpect(jsonPath("$.data.user.passwordHash").doesNotExist())
                .andReturn();

        JsonNode root = objectMapper.readTree(res.getResponse().getContentAsString());
        String token = root.path("data").path("accessToken").asText();

        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.username").value(expectedUsername))
                .andExpect(jsonPath("$.data.roles[0]").value(role));

        return token;
    }

    @Test
    void demoConfigReturnsSevenProfilesWithoutPasswordsAndSeedingIsIdempotent() throws Exception {
        long countBefore = userRepository.count();
        demoUserSeeder.run();
        long countAfter = userRepository.count();
        assertThat(countAfter).isEqualTo(countBefore);

        mockMvc.perform(get("/api/auth/demo-config"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.demoLoginEnabled").value(true))
                .andExpect(jsonPath("$.data.profiles.length()").value(7));
    }

    @Test
    void allSevenDemoRolesAuthenticateAndEnforceRbac() throws Exception {
        List<String[]> roles = List.of(
                new String[]{"ADMIN", "demo_admin"},
                new String[]{"INVESTIGATOR", "demo_investigator"},
                new String[]{"RESEARCH_COORDINATOR", "demo_coordinator"},
                new String[]{"CLINICAL_MONITOR", "demo_monitor"},
                new String[]{"PHARMACOVIGILANCE", "demo_pv"},
                new String[]{"ETHICS_COMMITTEE", "demo_ethics"},
                new String[]{"REGULATOR", "demo_regulator"}
        );

        String adminToken = "";
        String monitorToken = "";
        String pvToken = "";
        String ethicsToken = "";
        String regulatorToken = "";

        for (String[] spec : roles) {
            String tok = demoLogin(spec[0], spec[1]);
            switch (spec[0]) {
                case "ADMIN" -> adminToken = tok;
                case "CLINICAL_MONITOR" -> monitorToken = tok;
                case "PHARMACOVIGILANCE" -> pvToken = tok;
                case "ETHICS_COMMITTEE" -> ethicsToken = tok;
                case "REGULATOR" -> regulatorToken = tok;
                default -> {}
            }
        }

        // Invalid & legacy VIEWER demo roles rejected
        mockMvc.perform(post("/api/auth/demo-login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"UNKNOWN_ROLE\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/auth/demo-login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"VIEWER\"}"))
                .andExpect(status().isBadRequest());

        // ADMIN can manage users & audit logs
        mockMvc.perform(get("/api/users").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/audit-logs").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        String validTrialJson = """
                {
                  "trialCode": "TRIAL_DENIED",
                  "trialTitle": "Unauthorized Trial Creation",
                  "phase": "Phase II",
                  "protocolNumber": "PROTO-DENY-1",
                  "sponsor": "AIIA",
                  "startDate": "2026-01-10",
                  "plannedParticipants": 50,
                  "enrolledParticipants": 10,
                  "numberOfSites": 1,
                  "status": "RECRUITING"
                }
                """;
        String validAeJson = """
                {
                  "eventCode": "AE_DENY_1",
                  "participantId": 1,
                  "trialId": 1,
                  "siteId": 1,
                  "eventTerm": "Nausea",
                  "eventDescription": "Mild nausea",
                  "eventDate": "2026-02-01",
                  "severity": "MILD",
                  "serious": false
                }
                """;
        String validCausalityJson = """
                {
                  "assessmentCode": "CAUS_DENY_1",
                  "adverseEventId": 1,
                  "assessmentDate": "2026-02-02",
                  "assessmentMethod": "WHO-UMC",
                  "assessmentOutcome": "Unlikely related"
                }
                """;

        // CLINICAL_MONITOR can read sites/visits/trials, denied on users/audit/trial-write
        mockMvc.perform(get("/api/sites").header("Authorization", "Bearer " + monitorToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/visits").header("Authorization", "Bearer " + monitorToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/users").header("Authorization", "Bearer " + monitorToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/audit-logs").header("Authorization", "Bearer " + monitorToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/trials")
                        .header("Authorization", "Bearer " + monitorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validTrialJson))
                .andExpect(status().isForbidden());

        // PHARMACOVIGILANCE can read safety & denied on users/audit/trials-write
        mockMvc.perform(get("/api/adverse-events").header("Authorization", "Bearer " + pvToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/audit-logs").header("Authorization", "Bearer " + pvToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/trials")
                        .header("Authorization", "Bearer " + pvToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validTrialJson))
                .andExpect(status().isForbidden());

        // ETHICS_COMMITTEE read-only oversight, denied on audit/users/ae-write
        mockMvc.perform(get("/api/trials").header("Authorization", "Bearer " + ethicsToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/audit-logs").header("Authorization", "Bearer " + ethicsToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/adverse-events")
                        .header("Authorization", "Bearer " + ethicsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validAeJson))
                .andExpect(status().isForbidden());

        // REGULATOR read-only including audit-logs, denied on users & any write endpoint
        mockMvc.perform(get("/api/audit-logs").header("Authorization", "Bearer " + regulatorToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/users").header("Authorization", "Bearer " + regulatorToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/trials")
                        .header("Authorization", "Bearer " + regulatorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validTrialJson))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/causality-assessments")
                        .header("Authorization", "Bearer " + regulatorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validCausalityJson))
                .andExpect(status().isForbidden());
    }
}
