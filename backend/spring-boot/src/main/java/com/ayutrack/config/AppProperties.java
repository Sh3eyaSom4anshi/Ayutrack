package com.ayutrack.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@ConfigurationProperties(prefix = "app")
public class AppProperties {

    private final Security security = new Security();
    private final Ai ai = new Ai();
    private final Seed seed = new Seed();

    public Security getSecurity() {
        return security;
    }

    public Ai getAi() {
        return ai;
    }

    public Seed getSeed() {
        return seed;
    }

    public static class Security {
        private final Jwt jwt = new Jwt();
        private final Cors cors = new Cors();
        private final BootstrapAdmin bootstrapAdmin = new BootstrapAdmin();
        private final DemoLogin demoLogin = new DemoLogin();

        public Jwt getJwt() {
            return jwt;
        }

        public Cors getCors() {
            return cors;
        }

        public BootstrapAdmin getBootstrapAdmin() {
            return bootstrapAdmin;
        }

        public DemoLogin getDemoLogin() {
            return demoLogin;
        }
    }

    public static class DemoLogin {
        private boolean enabled = false;

        public boolean isEnabled() {
            return enabled;
        }

        public void setEnabled(boolean enabled) {
            this.enabled = enabled;
        }
    }

    public static class Jwt {
        private String secret;
        private long expirationMs = 3600000L;
        private long refreshExpirationMs = 86400000L;

        public String getSecret() {
            return secret;
        }

        public void setSecret(String secret) {
            this.secret = secret;
        }

        public long getExpirationMs() {
            return expirationMs;
        }

        public void setExpirationMs(long expirationMs) {
            this.expirationMs = expirationMs;
        }

        public long getRefreshExpirationMs() {
            return refreshExpirationMs;
        }

        public void setRefreshExpirationMs(long refreshExpirationMs) {
            this.refreshExpirationMs = refreshExpirationMs;
        }
    }

    public static class Cors {
        private List<String> allowedOrigins = List.of("http://localhost:3000", "http://localhost:8080");

        public List<String> getAllowedOrigins() {
            return allowedOrigins;
        }

        public void setAllowedOrigins(List<String> allowedOrigins) {
            this.allowedOrigins = allowedOrigins;
        }
    }

    public static class BootstrapAdmin {
        private boolean enabled = false;
        private String username = "admin";
        private String email = "admin@ayutrack.local";
        private String password = "";

        public boolean isEnabled() {
            return enabled;
        }

        public void setEnabled(boolean enabled) {
            this.enabled = enabled;
        }

        public String getUsername() {
            return username;
        }

        public void setUsername(String username) {
            this.username = username;
        }

        public String getEmail() {
            return email;
        }

        public void setEmail(String email) {
            this.email = email;
        }

        public String getPassword() {
            return password;
        }

        public void setPassword(String password) {
            this.password = password;
        }
    }

    public static class Ai {
        private String baseUrl = "http://localhost:8000";
        private String internalToken = "";
        private int connectTimeoutMs = 5000;
        private int readTimeoutMs = 15000;

        public String getBaseUrl() {
            return baseUrl;
        }

        public void setBaseUrl(String baseUrl) {
            this.baseUrl = baseUrl;
        }

        public String getInternalToken() {
            return internalToken;
        }

        public void setInternalToken(String internalToken) {
            this.internalToken = internalToken;
        }

        public int getConnectTimeoutMs() {
            return connectTimeoutMs;
        }

        public void setConnectTimeoutMs(int connectTimeoutMs) {
            this.connectTimeoutMs = connectTimeoutMs;
        }

        public int getReadTimeoutMs() {
            return readTimeoutMs;
        }

        public void setReadTimeoutMs(int readTimeoutMs) {
            this.readTimeoutMs = readTimeoutMs;
        }
    }

    public static class Seed {
        private boolean syntheticOnEmpty = true;
        private String dataDir = "ai_engine/data/synthetic_v3";
        private int limitTrials = 20;
        private int limitParticipants = 500;

        public boolean isSyntheticOnEmpty() {
            return syntheticOnEmpty;
        }

        public void setSyntheticOnEmpty(boolean syntheticOnEmpty) {
            this.syntheticOnEmpty = syntheticOnEmpty;
        }

        public String getDataDir() {
            return dataDir;
        }

        public void setDataDir(String dataDir) {
            this.dataDir = dataDir;
        }

        public int getLimitTrials() {
            return limitTrials;
        }

        public void setLimitTrials(int limitTrials) {
            this.limitTrials = limitTrials;
        }

        public int getLimitParticipants() {
            return limitParticipants;
        }

        public void setLimitParticipants(int limitParticipants) {
            this.limitParticipants = limitParticipants;
        }
    }
}
