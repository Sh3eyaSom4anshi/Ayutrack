package com.ayutrack.config;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.Ordered;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;
import org.springframework.core.env.Profiles;

import java.util.Map;

/**
 * Adds repository {@code .env} values as a low-priority fallback property source
 * when running outside the isolated {@code test} profile. OS environment variables,
 * JVM {@code -D} arguments, and test properties still take precedence.
 */
public class DotenvEnvironmentPostProcessor implements EnvironmentPostProcessor, Ordered {

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        if (environment.acceptsProfiles(Profiles.of("test"))) {
            return;
        }
        Map<String, Object> dotenvValues = DotenvSupport.loadDotenvMap();
        if (!dotenvValues.isEmpty()) {
            environment.getPropertySources().addLast(new MapPropertySource("ayutrackDotenv", dotenvValues));
        }
    }

    @Override
    public int getOrder() {
        return Ordered.LOWEST_PRECEDENCE;
    }
}
