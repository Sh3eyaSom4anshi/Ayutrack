import axios, { AxiosError, type AxiosRequestConfig } from "axios";
import type { ApiEnvelope, AuthResponse, UserProfile } from "@/types/ctms";

const ACCESS_TOKEN_KEY = "ayutrack_access_token";
const REFRESH_TOKEN_KEY = "ayutrack_refresh_token";
const USER_KEY = "ayutrack_user";
const REMEMBER_KEY = "ayutrack_remember_me";
const SAVED_USERNAME_KEY = "ayutrack_saved_username";

const API_BASE =
  import.meta.env.DEV && import.meta.env.VITE_USE_PROXY !== "false"
    ? ""
    : import.meta.env.VITE_API_BASE_URL || "";

export class ApiError extends Error {
  status: number;
  errorCode: string;
  fieldErrors: Record<string, string> | null;
  requestId: string | null;

  constructor(
    message: string,
    opts: {
      status?: number;
      errorCode?: string;
      fieldErrors?: Record<string, string> | null;
      requestId?: string | null;
    } = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = opts.status ?? 500;
    this.errorCode = opts.errorCode ?? "API_ERROR";
    this.fieldErrors = opts.fieldErrors ?? null;
    this.requestId = opts.requestId ?? null;
  }
}

export function createRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

function getActiveStorage(): Storage {
  const remember = localStorage.getItem(REMEMBER_KEY);
  return remember === "false" ? sessionStorage : localStorage;
}

export const tokenStorage = {
  getRememberMe: (): boolean => localStorage.getItem(REMEMBER_KEY) !== "false",
  setRememberMe: (remember: boolean) => {
    localStorage.setItem(REMEMBER_KEY, remember ? "true" : "false");
  },
  getSavedUsername: (): string => localStorage.getItem(SAVED_USERNAME_KEY) || "",
  setSavedUsername: (username: string | null) => {
    if (username) {
      localStorage.setItem(SAVED_USERNAME_KEY, username);
    } else {
      localStorage.removeItem(SAVED_USERNAME_KEY);
    }
  },
  getAccessToken: (): string | null =>
    sessionStorage.getItem(ACCESS_TOKEN_KEY) || localStorage.getItem(ACCESS_TOKEN_KEY),
  getRefreshToken: (): string | null =>
    sessionStorage.getItem(REFRESH_TOKEN_KEY) || localStorage.getItem(REFRESH_TOKEN_KEY),
  getUser: (): UserProfile | null => {
    try {
      const raw = sessionStorage.getItem(USER_KEY) || localStorage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as UserProfile) : null;
    } catch {
      return null;
    }
  },
  setSession: (authResponse?: Partial<AuthResponse> | null, remember?: boolean) => {
    if (!authResponse) return;
    if (typeof remember === "boolean") {
      tokenStorage.setRememberMe(remember);
    }
    const target = getActiveStorage();
    const other = target === localStorage ? sessionStorage : localStorage;
    other.removeItem(ACCESS_TOKEN_KEY);
    other.removeItem(REFRESH_TOKEN_KEY);
    other.removeItem(USER_KEY);

    if (authResponse.accessToken) target.setItem(ACCESS_TOKEN_KEY, authResponse.accessToken);
    if (authResponse.refreshToken) target.setItem(REFRESH_TOKEN_KEY, authResponse.refreshToken);
    if (authResponse.user) target.setItem(USER_KEY, JSON.stringify(authResponse.user));
  },
  setUser: (user?: UserProfile | null) => {
    if (!user) return;
    const target = getActiveStorage();
    target.setItem(USER_KEY, JSON.stringify(user));
  },
  clear: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
  },
};

export function buildQuery(params: Record<string, unknown> = {}): string {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") {
      qs.set(k, String(v));
    }
  });
  const s = qs.toString();
  return s ? `?${s}` : "";
}

export const http = axios.create({
  baseURL: API_BASE,
  timeout: 35000,
});

interface RetryConfig extends AxiosRequestConfig {
  _retried?: boolean;
  skipAuth?: boolean;
}

http.interceptors.request.use((config) => {
  const cfg = config as RetryConfig;
  cfg.headers = cfg.headers ?? {};
  cfg.headers["X-Request-ID"] = createRequestId();
  if (!cfg.skipAuth) {
    const token = tokenStorage.getAccessToken();
    if (token) {
      cfg.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  if (refreshPromise) return refreshPromise;

  const refreshToken = tokenStorage.getRefreshToken();
  if (!refreshToken) {
    tokenStorage.clear();
    window.dispatchEvent(new CustomEvent("ayutrack:auth-expired"));
    throw new ApiError("Session expired", { status: 401, errorCode: "NO_REFRESH_TOKEN" });
  }

  refreshPromise = (async () => {
    try {
      const res = await axios.post<ApiEnvelope<AuthResponse>>(
        `${API_BASE}/api/auth/refresh`,
        { refreshToken },
        { headers: { "Content-Type": "application/json", "X-Request-ID": createRequestId() } },
      );
      const data = res.data?.data;
      if (!res.data?.success || !data?.accessToken) {
        throw new Error("Refresh failed");
      }
      tokenStorage.setSession(data);
      return data.accessToken;
    } catch {
      tokenStorage.clear();
      window.dispatchEvent(new CustomEvent("ayutrack:auth-expired"));
      throw new ApiError("Session expired. Please sign in again.", {
        status: 401,
        errorCode: "TOKEN_REFRESH_FAILED",
      });
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiEnvelope<unknown>>) => {
    const original = error.config as RetryConfig | undefined;
    const status = error.response?.status;

    if (
      status === 401 &&
      original &&
      !original.skipAuth &&
      !original._retried &&
      !(original.url || "").startsWith("/api/auth/")
    ) {
      original._retried = true;
      const newToken = await refreshAccessToken();
      original.headers = original.headers ?? {};
      original.headers.Authorization = `Bearer ${newToken}`;
      return http.request(original);
    }

    if (!error.response) {
      throw new ApiError(
        "Unable to reach AyuTrack Spring Boot backend (:8080). Verify that the service is running.",
        { status: 0, errorCode: "NETWORK_ERROR" },
      );
    }

    const payload = error.response.data;
    const rawMsg = payload?.message || `Request failed (${error.response.status})`;
    const cleanMsg = /AI_UPSTREAM|AI service/i.test(rawMsg)
      ? "Research analytics service is temporarily unavailable."
      : rawMsg;
    throw new ApiError(cleanMsg, {
      status: error.response.status,
      errorCode: payload?.errorCode || "HTTP_ERROR",
      fieldErrors: payload?.fieldErrors || null,
      requestId: payload?.requestId || null,
    });
  },
);

function unwrap<T>(raw: ApiEnvelope<T> | T): T {
  if (raw && typeof raw === "object" && "success" in raw && "data" in raw) {
    return (raw as ApiEnvelope<T>).data;
  }
  return raw as T;
}

export const apiClient = {
  async get<T>(url: string, config?: RetryConfig): Promise<T> {
    const res = await http.get<ApiEnvelope<T> | T>(url, config);
    return unwrap<T>(res.data);
  },
  async post<T>(url: string, body?: unknown, config?: RetryConfig): Promise<T> {
    const res = await http.post<ApiEnvelope<T> | T>(url, body, config);
    return unwrap<T>(res.data);
  },
  async put<T>(url: string, body?: unknown, config?: RetryConfig): Promise<T> {
    const res = await http.put<ApiEnvelope<T> | T>(url, body, config);
    return unwrap<T>(res.data);
  },
  async patch<T>(url: string, body?: unknown, config?: RetryConfig): Promise<T> {
    const res = await http.patch<ApiEnvelope<T> | T>(url, body, config);
    return unwrap<T>(res.data);
  },
  async delete<T>(url: string, config?: RetryConfig): Promise<T> {
    const res = await http.delete<ApiEnvelope<T> | T>(url, config);
    return unwrap<T>(res.data);
  },
};
