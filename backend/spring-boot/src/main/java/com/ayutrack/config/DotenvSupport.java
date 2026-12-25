package com.ayutrack.config;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Discovers and parses the repository root {@code .env} file so Spring Boot and
 * the FastAPI AI service read identical environment configuration without requiring
 * manual shell exports.
 */
public final class DotenvSupport {

    private DotenvSupport() {}

    public static Map<String, Object> loadDotenvMap() {
        Path envPath = findDotenv();
        if (envPath == null) {
            return Map.of();
        }
        return parseEnvFile(envPath);
    }

    public static Map<String, Object> parseEnvFile(Path envPath) {
        if (envPath == null || !Files.isRegularFile(envPath)) {
            return Map.of();
        }
        Map<String, Object> values = new LinkedHashMap<>();
        try {
            List<String> lines = Files.readAllLines(envPath, StandardCharsets.UTF_8);
            for (String raw : lines) {
                String line = raw.trim();
                if (line.isEmpty() || line.startsWith("#")) {
                    continue;
                }
                if (line.startsWith("export ")) {
                    line = line.substring(7).trim();
                }
                int eq = line.indexOf('=');
                if (eq <= 0) {
                    continue;
                }
                String key = line.substring(0, eq).trim();
                String val = line.substring(eq + 1).trim();
                if ((val.startsWith("\"") && val.endsWith("\"") && val.length() >= 2)
                        || (val.startsWith("'") && val.endsWith("'") && val.length() >= 2)) {
                    val = val.substring(1, val.length() - 1);
                }
                if (!key.isEmpty()) {
                    values.put(key, val);
                }
            }
        } catch (IOException ignored) {
            return Map.of();
        }
        return values;
    }

    public static void preloadProfilePropertyIfUnset() {
        if (System.getProperty("spring.profiles.active") != null
                || System.getenv("SPRING_PROFILES_ACTIVE") != null) {
            return;
        }
        Map<String, Object> envMap = loadDotenvMap();
        Object profile = envMap.get("SPRING_PROFILES_ACTIVE");
        if (profile != null && !String.valueOf(profile).isBlank()) {
            System.setProperty("spring.profiles.active", String.valueOf(profile).trim());
        }
    }

    private static Path findDotenv() {
        Path cur = Paths.get("").toAbsolutePath().normalize();
        for (int depth = 0; depth < 5 && cur != null; depth++) {
            Path candidate = cur.resolve(".env");
            if (Files.isRegularFile(candidate)) {
                return candidate;
            }
            cur = cur.getParent();
        }
        return null;
    }
}
