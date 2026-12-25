package com.ayutrack;

import com.ayutrack.prediction.AiPrediction;
import com.ayutrack.prediction.AiPredictionRepository;
import com.ayutrack.prediction.PredictionStatus;
import com.ayutrack.user.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Set;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "app.seed.synthetic-on-empty=false")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AiIntegrationAndFailureTest {

    private static HttpServer mockAiServer;
    private static int mockAiPort;
    private static final AtomicInteger responseStatus = new AtomicInteger(200);
    private static final AtomicReference<String> lastAuthHeader = new AtomicReference<>();
    private static final AtomicReference<String> lastRequestIdHeader = new AtomicReference<>();
    private static final AtomicReference<String> lastRequestBody = new AtomicReference<>();

    @BeforeAll
    static void startMockAiServer() throws Exception {
        mockAiServer = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        mockAiPort = mockAiServer.getAddress().getPort();
        mockAiServer.createContext("/api/v1/ai/sae-risk/predict", exchange -> {
            lastAuthHeader.set(exchange.getRequestHeaders().getFirst("Authorization"));
            lastRequestIdHeader.set(exchange.getRequestHeaders().getFirst("X-Request-ID"));
            lastRequestBody.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));

            int code = responseStatus.get();
            String body;
            if (code == 200) {
                body = """
                        {
                          "request_id": "%s",
                          "record_id": "P_AI_001",
                          "model_name": "safety_signal_v3",
                          "model_version": "v3.0.0",
                          "prediction_type": "SAE_RISK_V3",
                          "prediction_horizon_days": 30,
                          "predicted_class": 1,
                          "predicted_probability": 0.7123,
                          "risk_score": 71.23,
                          "risk_category": "High",
                          "shap_available": true,
                          "explanation": ["Cumulative treatment exposure duration (days) pushed the prediction towards a higher predicted risk."],
                          "feature_contributions": [
                            {"feature":"exposure_duration_days","description":"Cumulative treatment exposure duration (days)","value":30,"shap_value":0.145,"direction":"INCREASES_RISK"}
                          ],
                          "disclaimer": "Statistical future SAE risk estimate for proactive monitoring only.",
                          "timestamp": "2026-12-05T10:00:00+00:00"
                        }
                        """.formatted(lastRequestIdHeader.get());
            } else {
                body = "{\"success\":false,\"message\":\"Simulated upstream AI failure\"}";
            }
            byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(code, bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        });
        mockAiServer.createContext("/health", exchange -> {
            byte[] bytes = "{\"status\":\"UP\",\"service\":\"AyuTrack FastAPI AI Service\",\"version\":\"1.0.0\"}"
                    .getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        });
        mockAiServer.createContext("/ready", exchange -> {
            byte[] bytes = "{\"ready\":true,\"models_loaded\":4,\"models_total\":4,\"shap_available\":true}"
                    .getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        });
        mockAiServer.createContext("/api/v1/ai/synthetic-trials", exchange -> {
            lastAuthHeader.set(exchange.getRequestHeaders().getFirst("Authorization"));
            byte[] bytes = "{\"total\":1,\"items\":[{\"trial_id\":\"TRIAL_0001\",\"trial_title\":\"Synthetic Trial\"}]}"
                    .getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        });
        mockAiServer.createContext("/api/v1/ai/synthetic-patients/P_SYN_01/sae-risk/predict", exchange -> {
            lastAuthHeader.set(exchange.getRequestHeaders().getFirst("Authorization"));
            byte[] bytes = """
                    {
                      "request_id": "req-syn-01",
                      "record_id": "P_SYN_01",
                      "model_name": "safety_signal_v3",
                      "model_version": "v3.0.0",
                      "prediction_type": "SAE_RISK_V3",
                      "predicted_class": 0,
                      "predicted_probability": 0.25,
                      "risk_score": 25.0,
                      "risk_category": "Low",
                      "shap_available": true,
                      "explanation": ["Sample synthetic explanation"],
                      "feature_contributions": []
                    }
                    """.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        });
        mockAiServer.start();
    }

    @AfterAll
    static void stopMockAiServer() {
        if (mockAiServer != null) {
            mockAiServer.stop(0);
        }
    }

    @DynamicPropertySource
    static void overrideAiProps(DynamicPropertyRegistry registry) {
        registry.add("app.ai.base-url", () -> "http://127.0.0.1:" + mockAiPort);
        registry.add("app.ai.internal-token", () -> "test-internal-service-token");
    }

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
    private AiPredictionRepository predictionRepository;

    private String investigatorToken;
    private static Long participantId;

    @BeforeEach
    void setupClinicalFixtures() throws Exception {
        responseStatus.set(200);
        if (!userRepository.existsByUsername("ai_inv")) {
            Role role = roleRepository.findByName(RoleName.INVESTIGATOR).orElseThrow();
            User u = new User();
            u.setUsername("ai_inv");
            u.setEmail("ai_inv@ayutrack.test");
            u.setFullName("AI Investigator");
            u.setPasswordHash(passwordEncoder.encode("AiPass123!"));
            u.setStatus(UserStatus.ACTIVE);
            u.setEnabled(true);
            u.setRoles(Set.of(role));
            userRepository.save(u);
        }
        if (!userRepository.existsByUsername("ai_admin")) {
            Role role = roleRepository.findByName(RoleName.ADMIN).orElseThrow();
            User u = new User();
            u.setUsername("ai_admin");
            u.setEmail("ai_admin@ayutrack.test");
            u.setFullName("AI Admin");
            u.setPasswordHash(passwordEncoder.encode("AiPass123!"));
            u.setStatus(UserStatus.ACTIVE);
            u.setEnabled(true);
            u.setRoles(Set.of(role));
            userRepository.save(u);
        }
        String adminToken = login("ai_admin", "AiPass123!");
        investigatorToken = login("ai_inv", "AiPass123!");

        if (participantId == null) {
            MvcResult tRes = mockMvc.perform(post("/api/trials")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {
                                      "trialCode": "TRIAL_AI_01",
                                      "trialTitle": "AI Integration Trial",
                                      "phase": "Phase II",
                                      "protocolNumber": "PROTO-AI-001",
                                      "sponsor": "AIIA",
                                      "startDate": "2026-01-01",
                                      "plannedParticipants": 50,
                                      "enrolledParticipants": 10,
                                      "numberOfSites": 1
                                    }
                                    """))
                    .andExpect(status().isCreated()).andReturn();
            long trialId = objectMapper.readTree(tRes.getResponse().getContentAsString()).path("data").path("id").asLong();

            MvcResult sRes = mockMvc.perform(post("/api/sites")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {
                                      "siteCode": "SITE_AI_01",
                                      "siteName": "AI Test Site"
                                    }
                                    """))
                    .andExpect(status().isCreated()).andReturn();
            long siteId = objectMapper.readTree(sRes.getResponse().getContentAsString()).path("data").path("id").asLong();

            MvcResult prRes = mockMvc.perform(post("/api/products")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {
                                      "productCode": "PROD_AI_01",
                                      "productName": "AYU-AI-VATI",
                                      "formulationType": "Vati",
                                      "productType": "Herbo_Mineral",
                                      "productCategory": "Herbo_Mineral"
                                    }
                                    """))
                    .andExpect(status().isCreated()).andReturn();
            long productId = objectMapper.readTree(prRes.getResponse().getContentAsString()).path("data").path("id").asLong();

            MvcResult pRes = mockMvc.perform(post("/api/participants")
                            .header("Authorization", "Bearer " + investigatorToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {
                                      "participantCode": "P_AI_001",
                                      "trialId": %d,
                                      "siteId": %d,
                                      "enrollmentDate": "2026-01-15",
                                      "age": 35,
                                      "medicalHistoryScore": 4,
                                      "currentMedicationRisk": 1
                                    }
                                    """.formatted(trialId, siteId)))
                    .andExpect(status().isCreated()).andReturn();
            participantId = objectMapper.readTree(pRes.getResponse().getContentAsString()).path("data").path("id").asLong();

            mockMvc.perform(post("/api/treatment-exposures")
                            .header("Authorization", "Bearer " + investigatorToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {
                                      "exposureCode": "EXP_AI_001",
                                      "participantId": %d,
                                      "productId": %d,
                                      "dose": 500.0,
                                      "doseUnit": "mg",
                                      "route": "Oral",
                                      "frequency": "BID",
                                      "startDate": "2026-02-01"
                                    }
                                    """.formatted(participantId, productId)))
                    .andExpect(status().isCreated());

            // Future AE after predictionDate 2026-03-01 MUST NOT leak into features!
            mockMvc.perform(post("/api/adverse-events")
                            .header("Authorization", "Bearer " + investigatorToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {
                                      "eventCode": "AE_AI_FUTURE",
                                      "participantId": %d,
                                      "eventTerm": "Future Event",
                                      "eventDescription": "Occurred after prediction date",
                                      "eventDate": "2026-04-01",
                                      "severity": "SEVERE",
                                      "seriousness": "HOSPITALIZATION",
                                      "serious": true
                                    }
                                    """.formatted(participantId)))
                    .andExpect(status().isCreated());
        }
    }

    private String login(String username, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk()).andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();
    }

    @Test
    void saePredictionPersistsSuccessWithTemporalLeakageProtectionAndAuthPropagation() throws Exception {
        responseStatus.set(200);
        mockMvc.perform(post("/api/predictions/sae-risk")
                        .header("Authorization", "Bearer " + investigatorToken)
                        .header("X-Request-ID", "sb-ai-req-100")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "participantId": %d,
                                  "predictionDate": "2026-03-01",
                                  "predictionHorizonDays": 30,
                                  "includeExplanation": true
                                }
                                """.formatted(participantId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.predictionStatus").value("SUCCESS"))
                .andExpect(jsonPath("$.data.riskCategory").value("High"))
                .andExpect(jsonPath("$.data.riskScore").value(71.23))
                .andExpect(jsonPath("$.data.explanation[0]").isNotEmpty());

        assertThat(lastAuthHeader.get()).isEqualTo("Bearer test-internal-service-token");
        assertThat(lastRequestIdHeader.get()).isEqualTo("sb-ai-req-100");

        // Verify strict temporal filtering: future AE on 2026-04-01 was NOT counted at 2026-03-01
        JsonNode sentPayload = objectMapper.readTree(lastRequestBody.get());
        assertThat(sentPayload.path("record_id").asText()).isEqualTo("P_AI_001");
        assertThat(sentPayload.path("previous_adverse_events").asInt()).isEqualTo(0);
        assertThat(sentPayload.path("previous_serious_events").asInt()).isEqualTo(0);
        assertThat(sentPayload.path("exposure_duration_days").asInt()).isEqualTo(28);

        // Verify prediction history endpoint returns saved record
        mockMvc.perform(get("/api/participants/" + participantId + "/predictions")
                        .header("Authorization", "Bearer " + investigatorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(1));
    }

    @Test
    void upstreamFailureIsRecordedAsFailedAndNeverFabricatesPrediction() throws Exception {
        responseStatus.set(503);
        mockMvc.perform(post("/api/predictions/sae-risk")
                        .header("Authorization", "Bearer " + investigatorToken)
                        .header("X-Request-ID", "sb-ai-fail-503")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "participantId": %d,
                                  "predictionDate": "2026-03-01"
                                }
                                """.formatted(participantId)))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errorCode").value("AI_MODEL_UNAVAILABLE"));

        List<AiPrediction> failedRows = predictionRepository.findAll().stream()
                .filter(p -> p.getRequestId().startsWith("sb-ai-fail-503"))
                .toList();
        assertThat(failedRows).hasSize(1);
        assertThat(failedRows.get(0).getPredictionStatus()).isEqualTo(PredictionStatus.FAILED);
        assertThat(failedRows.get(0).getRiskScore()).isNull();

        // Unrelated CTMS workflows continue operating normally
        mockMvc.perform(get("/api/participants/" + participantId)
                        .header("Authorization", "Bearer " + investigatorToken))
                .andExpect(status().isOk());
    }

    @Test
    void aiHealthReadinessAndSyntheticProxyEndpointsWork() throws Exception {
        mockMvc.perform(get("/api/ai/health")
                        .header("Authorization", "Bearer " + investigatorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("UP"));

        mockMvc.perform(get("/api/ai/readiness")
                        .header("Authorization", "Bearer " + investigatorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.ready").value(true));

        mockMvc.perform(get("/api/predictions/synthetic-trials")
                        .header("Authorization", "Bearer " + investigatorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.total").value(1));

        mockMvc.perform(post("/api/predictions/synthetic-patients/P_SYN_01/sae-risk/predict")
                        .header("Authorization", "Bearer " + investigatorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.record_id").value("P_SYN_01"))
                .andExpect(jsonPath("$.data.risk_category").value("Low"));
    }

    @Test
    void upstreamAuth403MapsToAiAuthErrorAndRecordsFailedAttempt(@org.junit.jupiter.api.io.TempDir java.nio.file.Path tempDir) throws Exception {
        java.nio.file.Path envFile = tempDir.resolve(".env");
        java.nio.file.Files.writeString(envFile, """
                # comment
                AI_INTERNAL_SERVICE_TOKEN="parsed-token-123"
                SPRING_PROFILES_ACTIVE=dev
                """);
        java.util.Map<String, Object> parsed = com.ayutrack.config.DotenvSupport.parseEnvFile(envFile);
        assertThat(parsed.get("AI_INTERNAL_SERVICE_TOKEN")).isEqualTo("parsed-token-123");
        assertThat(parsed.get("SPRING_PROFILES_ACTIVE")).isEqualTo("dev");

        responseStatus.set(403);
        mockMvc.perform(post("/api/predictions/sae-risk")
                        .header("Authorization", "Bearer " + investigatorToken)
                        .header("X-Request-ID", "sb-ai-auth-403")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "participantId": %d,
                                  "predictionDate": "2026-03-01"
                                }
                                """.formatted(participantId)))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errorCode").value("AI_AUTH_ERROR"));

        List<AiPrediction> failedRows = predictionRepository.findAll().stream()
                .filter(p -> "sb-ai-auth-403".equals(p.getRequestId()))
                .toList();
        assertThat(failedRows).hasSize(1);
        assertThat(failedRows.get(0).getPredictionStatus()).isEqualTo(PredictionStatus.FAILED);
        assertThat(failedRows.get(0).getRiskScore()).isNull();
    }
}
