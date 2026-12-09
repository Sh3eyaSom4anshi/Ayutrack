package com.ayutrack;

import com.ayutrack.user.*;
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

import java.util.Set;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "app.seed.synthetic-on-empty=false")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ClinicalWorkflowAndRbacTest {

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
    private String investigatorToken;

    @BeforeEach
    void setupUsers() throws Exception {
        ensureUser("admin_test", "admin_test@ayutrack.test", "AdminPass123!", RoleName.ADMIN);
        ensureUser("inv_test", "inv_test@ayutrack.test", "InvPass123!", RoleName.INVESTIGATOR);

        adminToken = loginAndGetToken("admin_test", "AdminPass123!");
        investigatorToken = loginAndGetToken("inv_test", "InvPass123!");
    }

    private void ensureUser(String username, String email, String rawPwd, RoleName roleName) {
        if (userRepository.existsByUsername(username)) {
            return;
        }
        Role role = roleRepository.findByName(roleName).orElseThrow();
        User u = new User();
        u.setUsername(username);
        u.setEmail(email);
        u.setFullName(username);
        u.setPasswordHash(passwordEncoder.encode(rawPwd));
        u.setStatus(UserStatus.ACTIVE);
        u.setEnabled(true);
        u.setRoles(Set.of(role));
        userRepository.save(u);
    }

    private String loginAndGetToken(String username, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();
    }

    @Test
    void fullCtmsAndPharmacovigilanceWorkflowWorksWithRbac() throws Exception {
        // 1. Admin creates user
        mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "coord1",
                                  "email": "coord1@ayutrack.test",
                                  "password": "CoordPass123!",
                                  "fullName": "Coordinator One",
                                  "roles": ["RESEARCH_COORDINATOR"]
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.roles[0]").value("RESEARCH_COORDINATOR"));

        String coordToken = loginAndGetToken("coord1", "CoordPass123!");

        // 2. Coordinator creates Trial
        MvcResult trialRes = mockMvc.perform(post("/api/trials")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "trialCode": "TRIAL_UNIT_01",
                                  "trialTitle": "Ayurvedic Formulation Safety Study",
                                  "phase": "Phase II",
                                  "protocolNumber": "PROTO-UNIT-001",
                                  "sponsor": "AIIA",
                                  "startDate": "2026-01-10",
                                  "plannedParticipants": 100,
                                  "enrolledParticipants": 50,
                                  "numberOfSites": 1,
                                  "status": "RECRUITING"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long trialId = objectMapper.readTree(trialRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        // 3. Coordinator creates Research Site and assigns to Trial
        MvcResult siteRes = mockMvc.perform(post("/api/sites")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "siteCode": "SITE_UNIT_01",
                                  "siteName": "AIIA Clinical Site",
                                  "city": "New Delhi",
                                  "country": "India"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long siteId = objectMapper.readTree(siteRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(post("/api/trials/" + trialId + "/sites/" + siteId)
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"plannedParticipants\":50,\"enrolledParticipants\":25}"))
                .andExpect(status().isCreated());

        // Cannot delete site while linked to trial
        mockMvc.perform(delete("/api/sites/" + siteId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isConflict());

        // 4. Create Investigational Product + Ingredient + Treatment Arm
        MvcResult prodRes = mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "productCode": "PROD_UNIT_01",
                                  "productName": "AYU-TEST-CHURNA",
                                  "formulationType": "Churna",
                                  "productType": "Ayurveda Formulation",
                                  "productCategory": "Classical_Ayurvedic"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long productId = objectMapper.readTree(prodRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        MvcResult armRes = mockMvc.perform(post("/api/trials/" + trialId + "/treatment-arms")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "armCode": "ARM_UNIT_01",
                                  "armName": "Active Ayurveda Arm",
                                  "interventionType": "Investigational_Product",
                                  "productId": %d,
                                  "plannedDose": 500.0,
                                  "doseUnit": "mg",
                                  "administrationRoute": "Oral",
                                  "frequency": "BID",
                                  "plannedDurationDays": 90
                                }
                                """.formatted(productId)))
                .andExpect(status().isCreated())
                .andReturn();
        long armId = objectMapper.readTree(armRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        // 5. Investigator enrolls Participant
        MvcResult partRes = mockMvc.perform(post("/api/participants")
                        .header("Authorization", "Bearer " + investigatorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "participantCode": "P_UNIT_001",
                                  "trialId": %d,
                                  "siteId": %d,
                                  "enrollmentDate": "2026-02-01",
                                  "age": 48,
                                  "medicalHistoryScore": 3,
                                  "currentMedicationRisk": 1
                                }
                                """.formatted(trialId, siteId)))
                .andExpect(status().isCreated())
                .andReturn();
        long participantId = objectMapper.readTree(partRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        // 6. Record Treatment Exposure, Visit, Adverse Event, and 2 Causality Assessments (history preserved)
        mockMvc.perform(post("/api/treatment-exposures")
                        .header("Authorization", "Bearer " + investigatorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "exposureCode": "EXP_UNIT_001",
                                  "participantId": %d,
                                  "productId": %d,
                                  "treatmentArmId": %d,
                                  "dose": 500.0,
                                  "doseUnit": "mg",
                                  "route": "Oral",
                                  "frequency": "BID",
                                  "startDate": "2026-02-02"
                                }
                                """.formatted(participantId, productId, armId)))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/visits")
                        .header("Authorization", "Bearer " + investigatorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "visitCode": "VIS_UNIT_001",
                                  "participantId": %d,
                                  "visitNumber": 1,
                                  "scheduledDate": "2026-02-15",
                                  "actualDate": "2026-02-15",
                                  "visitStatus": "COMPLETED"
                                }
                                """.formatted(participantId)))
                .andExpect(status().isCreated());

        MvcResult aeRes = mockMvc.perform(post("/api/adverse-events")
                        .header("Authorization", "Bearer " + investigatorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "eventCode": "AE_UNIT_001",
                                  "participantId": %d,
                                  "eventTerm": "Mild Nausea",
                                  "eventDescription": "Transient mild nausea post dose",
                                  "eventDate": "2026-02-16",
                                  "severity": "MILD",
                                  "seriousness": "NON_SERIOUS",
                                  "serious": false
                                }
                                """.formatted(participantId)))
                .andExpect(status().isCreated())
                .andReturn();
        long aeId = objectMapper.readTree(aeRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        // Coordinator cannot submit investigator causality assessment
        mockMvc.perform(post("/api/causality-assessments")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "assessmentCode": "CAUS_UNIT_FORBIDDEN",
                                  "adverseEventId": %d,
                                  "assessmentDate": "2026-02-17",
                                  "assessmentMethod": "WHO-UMC",
                                  "assessmentOutcome": "Possible"
                                }
                                """.formatted(aeId)))
                .andExpect(status().isForbidden());

        // Investigator submits two causality assessments -> history has 2 entries
        mockMvc.perform(post("/api/causality-assessments")
                        .header("Authorization", "Bearer " + investigatorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "assessmentCode": "CAUS_UNIT_01",
                                  "adverseEventId": %d,
                                  "suspectedProductId": %d,
                                  "assessmentDate": "2026-02-17",
                                  "assessmentMethod": "WHO-UMC",
                                  "assessmentOutcome": "Possible",
                                  "assessmentNotes": "Initial review"
                                }
                                """.formatted(aeId, productId)))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/causality-assessments")
                        .header("Authorization", "Bearer " + investigatorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "assessmentCode": "CAUS_UNIT_02",
                                  "adverseEventId": %d,
                                  "suspectedProductId": %d,
                                  "assessmentDate": "2026-02-20",
                                  "assessmentMethod": "Naranjo",
                                  "assessmentOutcome": "Probable",
                                  "assessmentNotes": "Follow-up review"
                                }
                                """.formatted(aeId, productId)))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/adverse-events/" + aeId + "/causality-assessments")
                        .header("Authorization", "Bearer " + investigatorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(2));

        // 7. Admin verifies audit logs recorded actions
        MvcResult auditRes = mockMvc.perform(get("/api/audit-logs")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode auditJson = objectMapper.readTree(auditRes.getResponse().getContentAsString());
        assert auditJson.path("data").path("totalElements").asLong() >= 5;
    }
}
