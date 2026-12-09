import React, { createContext, useCallback, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { tokenStorage } from '../services/apiClient';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => tokenStorage.getUser());
  const [loading, setLoading] = useState(() => Boolean(tokenStorage.getAccessToken()));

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
    window.addEventListener('ayutrack:auth-expired', handleExpired);
    return () => window.removeEventListener('ayutrack:auth-expired', handleExpired);
  }, []);

  const login = useCallback(async (username, password, rememberMe = true) => {
    const authRes = await authService.login({ username, password }, { rememberMe });
    setUser(authRes.user);
    return authRes;
  }, []);

  const register = useCallback(async (payload) => {
    const authRes = await authService.register(payload);
    setUser(authRes.user);
    return authRes;
  }, []);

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
