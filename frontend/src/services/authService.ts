import { apiClient, tokenStorage } from "./apiClient";
import type { AuthResponse, DemoConfigResponse, RoleName, UserProfile } from "@/types/ctms";

export const authService = {
  async login(
    credentials: { username: string; password: string },
    remember = true,
  ): Promise<AuthResponse> {
    const data = await apiClient.post<AuthResponse>("/api/auth/login", credentials, {
      skipAuth: true,
    });
    tokenStorage.setSession(data, remember);
    tokenStorage.setSavedUsername(remember ? credentials.username.trim() : null);
    return data;
  },

  async getDemoConfig(signal?: AbortSignal): Promise<DemoConfigResponse> {
    return apiClient.get<DemoConfigResponse>("/api/auth/demo-config", {
      skipAuth: true,
      signal,
    });
  },

  async demoLogin(role: RoleName): Promise<AuthResponse> {
    const data = await apiClient.post<AuthResponse>(
      "/api/auth/demo-login",
      { role },
      { skipAuth: true },
    );
    tokenStorage.setSession(data, true);
    return data;
  },

  async logout(): Promise<void> {
    const refreshToken = tokenStorage.getRefreshToken();
    try {
      if (tokenStorage.getAccessToken()) {
        await apiClient.post<void>("/api/auth/logout", { refreshToken });
      }
    } finally {
      tokenStorage.clear();
    }
  },

  async me(): Promise<UserProfile> {
    const profile = await apiClient.get<UserProfile>("/api/auth/me");
    tokenStorage.setUser(profile);
    return profile;
  },
};
