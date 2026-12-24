import { apiClient, tokenStorage } from "./apiClient";
import type { AuthResponse, UserProfile } from "@/types/ctms";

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

  async register(payload: {
    username: string;
    email: string;
    fullName: string;
    password: string;
  }): Promise<AuthResponse> {
    const data = await apiClient.post<AuthResponse>("/api/auth/register", payload, {
      skipAuth: true,
    });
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
