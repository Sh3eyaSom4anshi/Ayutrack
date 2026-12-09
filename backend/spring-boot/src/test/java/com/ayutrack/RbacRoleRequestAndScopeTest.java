package com.ayutrack;

import com.ayutrack.user.Role;
import com.ayutrack.user.RoleName;
import com.ayutrack.user.RoleRepository;
import com.ayutrack.user.User;
import com.ayutrack.user.UserRepository;
import com.ayutrack.user.UserStatus;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "app.seed.synthetic-on-empty=false")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RbacRoleRequestAndScopeTest {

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

    private String adminToken;

    @BeforeEach
    void setupAdmin() throws Exception {
        if (!userRepository.existsByUsername("rbac_admin")) {
            Role adminRole = roleRepository.findByName(RoleName.ADMIN).orElseThrow();
            User u = new User();
            u.setUsername("rbac_admin");
            u.setEmail("rbac_admin@ayutrack.test");
            u.setFullName("RBAC Admin");
            u.setPasswordHash(passwordEncoder.encode("AdminPass123!"));
            u.setStatus(UserStatus.ACTIVE);
            u.setEnabled(true);
            u.setRoles(Set.of(adminRole));
            userRepository.save(u);
        }
        adminToken = login("rbac_admin", "AdminPass123!");
    }

    private String login(String identifier, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + identifier + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();
    }

    private JsonNode registerUser(String username, String email, String fullName, String requestedRole) throws Exception {
        String body = """
                {
                  "username": "%s",
                  "email": "%s",
                  "password": "Password123!",
                  "fullName": "%s",
                  "requestedRole": "%s"
                }
                """.formatted(username, email, fullName, requestedRole);

        MvcResult res = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.user.roles[0]").value("VIEWER"))
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("data");
    }

    @Test
    void adminCannotSelfRegisterAndAllSevenPermittedRolesRegisterSafely() throws Exception {
        // ADMIN cannot self-register
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "rogue_admin",
                                  "email": "rogue@ayutrack.test",
                                  "password": "Password123!",
                                  "fullName": "Rogue Admin",
                                  "requestedRole": "ADMIN"
                                }
                                """))
                .andExpect(status().isBadRequest());

        // VIEWER receives immediate VIEWER access with no pending request
        JsonNode viewerReg = registerUser("rbac_viewer", "rbac_viewer@ayutrack.test", "Viewer User", "VIEWER");
        assertThat(viewerReg.path("user").path("pendingRequestedRole").isNull()).isTrue();

        // Login with email also works
        String viewerByEmailToken = login("rbac_viewer@ayutrack.test", "Password123!");
        assertThat(viewerByEmailToken).isNotBlank();

        // All 6 professional roles start as VIEWER and create PENDING requests
        List<String> professionalRoles = List.of(
                "INVESTIGATOR",
                "RESEARCH_COORDINATOR",
                "CLINICAL_MONITOR",
                "ETHICS_COMMITTEE",
                "PHARMACOVIGILANCE",
                "REGULATOR"
        );

        for (String role : professionalRoles) {
            String uname = "reg_" + role.toLowerCase();
            JsonNode data = registerUser(uname, uname + "@ayutrack.test", "Dr. " + role, role);
            assertThat(data.path("user").path("roles").get(0).asText()).isEqualTo("VIEWER");
            assertThat(data.path("user").path("pendingRequestedRole").asText()).isEqualTo(role);

            String token = data.path("accessToken").asText();
            // Cannot approve own request or view admin queue
            mockMvc.perform(get("/api/role-requests")
                            .header("Authorization", "Bearer " + token))
                    .andExpect(status().isForbidden());

            // Can view own request
            mockMvc.perform(get("/api/role-requests/my")
                            .header("Authorization", "Bearer " + token))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data[0].requestedRole").value(role))
                    .andExpect(jsonPath("$.data[0].status").value("PENDING"));
        }
    }

    @Test
    void adminApprovalAndRejectionWorkflowUpdatesRolesTokensAndAuditTrail() throws Exception {
        JsonNode pvReg = registerUser("pv_applicant", "pv_app@ayutrack.test", "Dr. PV Applicant", "PHARMACOVIGILANCE");
        String pvRefreshToken = pvReg.path("refreshToken").asText();
        String pvAccessToken = pvReg.path("accessToken").asText();

        JsonNode rejReg = registerUser("mon_rejected", "mon_rej@ayutrack.test", "Monitor Rejected", "CLINICAL_MONITOR");
        String rejToken = rejReg.path("accessToken").asText();

        // VIEWER cannot access adverse events before approval
        mockMvc.perform(get("/api/adverse-events")
                        .header("Authorization", "Bearer " + pvAccessToken))
                .andExpect(status().isForbidden());

        // Admin lists pending requests
        MvcResult listRes = mockMvc.perform(get("/api/role-requests")
                        .param("status", "PENDING")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.summary.pendingCount").isNumber())
                .andReturn();

        JsonNode items = objectMapper.readTree(listRes.getResponse().getContentAsString())
                .path("data").path("items");

        long pvReqId = -1;
        long rejReqId = -1;
        for (JsonNode item : items) {
            if ("pv_applicant".equals(item.path("username").asText())) {
                pvReqId = item.path("id").asLong();
            } else if ("mon_rejected".equals(item.path("username").asText())) {
                rejReqId = item.path("id").asLong();
            }
        }
        assertThat(pvReqId).isPositive();
        assertThat(rejReqId).isPositive();

        // Approve pv_applicant with review comments
        mockMvc.perform(post("/api/role-requests/" + pvReqId + "/approve")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reviewComments\":\"Safety officer credentials verified\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("APPROVED"))
                .andExpect(jsonPath("$.data.reviewedByUsername").value("rbac_admin"))
                .andExpect(jsonPath("$.data.reviewComments").value("Safety officer credentials verified"));

        // Refresh token issues updated role PHARMACOVIGILANCE
        MvcResult refreshRes = mockMvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"" + pvRefreshToken + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.user.roles[0]").value("PHARMACOVIGILANCE"))
                .andReturn();
        String newPvToken = objectMapper.readTree(refreshRes.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();

        // Approved user can now access adverse events, but still gets 403 on visits and audit logs
        mockMvc.perform(get("/api/adverse-events")
                        .header("Authorization", "Bearer " + newPvToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/visits")
                        .header("Authorization", "Bearer " + newPvToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/audit-logs")
                        .header("Authorization", "Bearer " + newPvToken))
                .andExpect(status().isForbidden());

        // Reject mon_rejected
        mockMvc.perform(post("/api/role-requests/" + rejReqId + "/reject")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reviewComments\":\"Missing site authorization\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("REJECTED"))
                .andExpect(jsonPath("$.data.reviewComments").value("Missing site authorization"));

        // Rejected user remains VIEWER and cannot access monitoring endpoints
        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + rejToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.roles[0]").value("VIEWER"));
        mockMvc.perform(get("/api/sites")
                        .header("Authorization", "Bearer " + rejToken))
                .andExpect(status().isForbidden());

        // Audit logs contain approval & rejection entries
        MvcResult auditRes = mockMvc.perform(get("/api/audit-logs")
                        .param("action", "ROLE_REQUEST_APPROVED")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(objectMapper.readTree(auditRes.getResponse().getContentAsString())
                .path("data").path("totalElements").asLong()).isGreaterThanOrEqualTo(1);
    }

    @Test
    void roleMatrixAndRecordLevelScopeIsolationWorkAcrossRoles() throws Exception {
        // Create scoped users directly via Admin API
        createAndLoginUser("mon_u", "mon_u@ayutrack.test", "CLINICAL_MONITOR");
        createAndLoginUser("eth_u", "eth_u@ayutrack.test", "ETHICS_COMMITTEE");
        createAndLoginUser("reg_u", "reg_u@ayutrack.test", "REGULATOR");
        long scopedInvId = createUser("scoped_inv", "scoped_inv@ayutrack.test", "INVESTIGATOR");

        String monToken = login("mon_u", "RolePass123!");
        String ethToken = login("eth_u", "RolePass123!");
        String regToken = login("reg_u", "RolePass123!");
        String invToken = login("scoped_inv", "RolePass123!");

        // Role matrix checks
        // Monitor: can read sites & visits, cannot create trials or read audit logs
        mockMvc.perform(get("/api/sites").header("Authorization", "Bearer " + monToken)).andExpect(status().isOk());
        mockMvc.perform(get("/api/visits").header("Authorization", "Bearer " + monToken)).andExpect(status().isOk());
        mockMvc.perform(get("/api/audit-logs").header("Authorization", "Bearer " + monToken)).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/trials").header("Authorization", "Bearer " + monToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "trialCode": "TRIAL_FORBIDDEN_MON",
                          "trialTitle": "Unauthorized Trial",
                          "phase": "Phase II",
                          "protocolNumber": "PROTO-FORBIDDEN-MON",
                          "sponsor": "AIIA",
                          "startDate": "2026-01-10"
                        }
                        """)).andExpect(status().isForbidden());

        // Ethics: can read trials & adverse events, cannot read participants or visits
        mockMvc.perform(get("/api/trials").header("Authorization", "Bearer " + ethToken)).andExpect(status().isOk());
        mockMvc.perform(get("/api/adverse-events").header("Authorization", "Bearer " + ethToken)).andExpect(status().isOk());
        mockMvc.perform(get("/api/participants").header("Authorization", "Bearer " + ethToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/visits").header("Authorization", "Bearer " + ethToken)).andExpect(status().isForbidden());

        // Regulator: read-only access to trials, adverse-events, audit-logs; 403 on mutations and users
        mockMvc.perform(get("/api/trials").header("Authorization", "Bearer " + regToken)).andExpect(status().isOk());
        mockMvc.perform(get("/api/audit-logs").header("Authorization", "Bearer " + regToken)).andExpect(status().isOk());
        mockMvc.perform(get("/api/users").header("Authorization", "Bearer " + regToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/participants").header("Authorization", "Bearer " + regToken)).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/trials").header("Authorization", "Bearer " + regToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "trialCode": "TRIAL_FORBIDDEN_REG",
                          "trialTitle": "Regulator Read-Only Test",
                          "phase": "Phase II",
                          "protocolNumber": "PROTO-FORBIDDEN-REG",
                          "sponsor": "AIIA",
                          "startDate": "2026-01-10"
                        }
                        """)).andExpect(status().isForbidden());

        // Record-level access isolation: create 2 trials, 2 sites, 2 participants
        long t1 = createTrial("SCOPE_T1", "PROTO-ST1");
        long t2 = createTrial("SCOPE_T2", "PROTO-ST2");
        long s1 = createSite("SCOPE_S1", "Scope Site 1");
        long s2 = createSite("SCOPE_S2", "Scope Site 2");
        assignSite(t1, s1);
        assignSite(t2, s2);
        long p1 = createParticipant("SCOPE_P1", t1, s1);
        long p2 = createParticipant("SCOPE_P2", t2, s2);

        // Assign scoped_inv strictly to Trial 1 and Site 1
        mockMvc.perform(put("/api/users/" + scopedInvId + "/assignments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"trialIds\":[" + t1 + "],\"siteIds\":[" + s1 + "]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.trialIds[0]").value(t1))
                .andExpect(jsonPath("$.data.siteIds[0]").value(s1));

        // Scoped investigator CAN access Trial 1, Site 1, Participant 1
        mockMvc.perform(get("/api/trials/" + t1).header("Authorization", "Bearer " + invToken)).andExpect(status().isOk());
        mockMvc.perform(get("/api/sites/" + s1).header("Authorization", "Bearer " + invToken)).andExpect(status().isOk());
        mockMvc.perform(get("/api/participants/" + p1).header("Authorization", "Bearer " + invToken)).andExpect(status().isOk());

        // Scoped investigator gets 403 on Trial 2, Site 2, Participant 2
        mockMvc.perform(get("/api/trials/" + t2).header("Authorization", "Bearer " + invToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/sites/" + s2).header("Authorization", "Bearer " + invToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/participants/" + p2).header("Authorization", "Bearer " + invToken)).andExpect(status().isForbidden());

        // Scoped participant list returns ONLY p1, not p2
        MvcResult partList = mockMvc.perform(get("/api/participants").header("Authorization", "Bearer " + invToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode partItems = objectMapper.readTree(partList.getResponse().getContentAsString()).path("data").path("items");
        assertThat(partItems.size()).isEqualTo(1);
        assertThat(partItems.get(0).path("id").asLong()).isEqualTo(p1);
    }

    private long createUser(String username, String email, String role) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "%s",
                                  "email": "%s",
                                  "password": "RolePass123!",
                                  "fullName": "Test %s",
                                  "roles": ["%s"]
                                }
                                """.formatted(username, email, role, role)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("id").asLong();
    }

    private void createAndLoginUser(String username, String email, String role) throws Exception {
        createUser(username, email, role);
    }

    private long createTrial(String code, String proto) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/trials")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "trialCode": "%s",
                                  "trialTitle": "Trial %s",
                                  "phase": "Phase II",
                                  "protocolNumber": "%s",
                                  "sponsor": "AIIA",
                                  "startDate": "2026-01-10",
                                  "status": "RECRUITING"
                                }
                                """.formatted(code, code, proto)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("id").asLong();
    }

    private long createSite(String code, String name) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/sites")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "siteCode": "%s",
                                  "siteName": "%s",
                                  "city": "Pune",
                                  "country": "India"
                                }
                                """.formatted(code, name)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("id").asLong();
    }

    private void assignSite(long trialId, long siteId) throws Exception {
        mockMvc.perform(post("/api/trials/" + trialId + "/sites/" + siteId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"plannedParticipants\":20,\"enrolledParticipants\":5}"))
                .andExpect(status().isCreated());
    }

    private long createParticipant(String code, long trialId, long siteId) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/participants")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "participantCode": "%s",
                                  "trialId": %d,
                                  "siteId": %d,
                                  "enrollmentDate": "2026-02-01",
                                  "age": 42
                                }
                                """.formatted(code, trialId, siteId)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("id").asLong();
    }
}
