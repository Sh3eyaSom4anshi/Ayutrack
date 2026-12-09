import { apiClient, tokenStorage } from './apiClient';

export const authService = {
  async login(credentials, { rememberMe = true } = {}) {
    const data = await apiClient.post('/api/auth/login', credentials, { skipAuth: true });
    tokenStorage.setSession(data, { rememberMe });
    return data;
  },

  async register(payload) {
    const data = await apiClient.post('/api/auth/register', payload, { skipAuth: true });
    tokenStorage.setSession(data, { rememberMe: true });
    return data;
  },

  async refresh() {
    const refreshToken = tokenStorage.getRefreshToken();
    if (!refreshToken) return null;
    const data = await apiClient.post('/api/auth/refresh', { refreshToken }, { skipAuth: true });
    tokenStorage.setSession(data);
    return data;
  },

  async logout() {
    const refreshToken = tokenStorage.getRefreshToken();
    try {
      if (tokenStorage.getAccessToken()) {
        await apiClient.post('/api/auth/logout', { refreshToken });
      }
    } finally {
      tokenStorage.clear();
    }
  },

  async me() {
    const profile = await apiClient.get('/api/auth/me');
    tokenStorage.setUser(profile);
    return profile;
  },
};
