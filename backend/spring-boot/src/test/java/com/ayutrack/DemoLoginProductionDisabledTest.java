package com.ayutrack;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "app.seed.synthetic-on-empty=false",
        "app.security.demo-login.enabled=false"
})
@AutoConfigureMockMvc
@ActiveProfiles("test")
class DemoLoginProductionDisabledTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void demoLoginIsDisabledWhenFlagIsFalse() throws Exception {
        mockMvc.perform(get("/api/auth/demo-config"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.demoLoginEnabled").value(false))
                .andExpect(jsonPath("$.data.profiles.length()").value(0));

        mockMvc.perform(post("/api/auth/demo-login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"ADMIN\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.errorCode").value("FORBIDDEN"));
    }
}
