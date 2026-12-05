package com.ayutrack.aiintegration;

import com.ayutrack.config.AppProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import java.time.Duration;

@Configuration
public class AiRestClientConfig {

    @Bean
    public RestClient aiServiceRestClient(AppProperties appProperties) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofMillis(appProperties.getAi().getConnectTimeoutMs()));
        factory.setReadTimeout(Duration.ofMillis(appProperties.getAi().getReadTimeoutMs()));

        return RestClient.builder()
                .baseUrl(appProperties.getAi().getBaseUrl())
                .requestFactory(factory)
                .build();
    }
}
