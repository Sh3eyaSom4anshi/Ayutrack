import React, { createContext, useCallback, useEffect, useState } from "react";
import { authService } from "@/services/authService";
import { tokenStorage } from "@/services/apiClient";
import type { AuthResponse, UserProfile } from "@/types/ctms";

interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (username: string, password: string, remember?: boolean) => Promise<AuthResponse>;
  register: (payload: {
    username: string;
    email: string;
    fullName: string;
    password: string;
  }) => Promise<AuthResponse>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<UserProfile | null>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() => tokenStorage.getUser());
  const [loading, setLoading] = useState<boolean>(() => Boolean(tokenStorage.getAccessToken()));

  const refreshProfile = useCallback(async () => {
    const token = tokenStorage.getAccessToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const profile = await authService.me();
      setUser(profile);
      return profile;
    } catch {
      tokenStorage.clear();
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    const handleExpired = () => {
      tokenStorage.clear();
      setUser(null);
    };
    window.addEventListener("ayutrack:auth-expired", handleExpired);
    return () => window.removeEventListener("ayutrack:auth-expired", handleExpired);
  }, []);

  const login = useCallback(async (username: string, password: string, remember = true) => {
    const res = await authService.login({ username, password }, remember);
    setUser(res.user);
    return res;
  }, []);

  const register = useCallback(
    async (payload: { username: string; email: string; fullName: string; password: string }) => {
      const res = await authService.register(payload);
      setUser(res.user);
      return res;
    },
    [],
  );

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user && tokenStorage.getAccessToken()),
        loading,
        login,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
