const ACCESS_TOKEN_KEY = 'ayutrack_access_token';
const REFRESH_TOKEN_KEY = 'ayutrack_refresh_token';
const USER_KEY = 'ayutrack_user';

function getStorageForWrite(rememberMe) {
  if (rememberMe === false) return sessionStorage;
  if (rememberMe === true) return localStorage;
  return sessionStorage.getItem(ACCESS_TOKEN_KEY) && !localStorage.getItem(ACCESS_TOKEN_KEY)
    ? sessionStorage
    : localStorage;
}

function readFromStores(key) {
  return localStorage.getItem(key) ?? sessionStorage.getItem(key);
}

const API_BASE =
  import.meta.env.DEV && import.meta.env.VITE_USE_PROXY !== 'false'
    ? ''
    : (import.meta.env.VITE_API_BASE_URL || '');

export class ApiError extends Error {
  constructor(message, { status = 500, errorCode = 'API_ERROR', fieldErrors = null, requestId = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errorCode = errorCode;
    this.fieldErrors = fieldErrors;
    this.requestId = requestId;
  }
}

export function createRequestId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

export const tokenStorage = {
  getAccessToken: () => readFromStores(ACCESS_TOKEN_KEY),
  getRefreshToken: () => readFromStores(REFRESH_TOKEN_KEY),
  getUser: () => {
    try {
      const raw = readFromStores(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  setSession: (authResponse, { rememberMe } = {}) => {
    if (!authResponse) return;
    const store = getStorageForWrite(rememberMe);
    const other = store === localStorage ? sessionStorage : localStorage;
    if (rememberMe !== undefined) {
      other.removeItem(ACCESS_TOKEN_KEY);
      other.removeItem(REFRESH_TOKEN_KEY);
      other.removeItem(USER_KEY);
    }
    if (authResponse.accessToken) {
      store.setItem(ACCESS_TOKEN_KEY, authResponse.accessToken);
    }
    if (authResponse.refreshToken) {
      store.setItem(REFRESH_TOKEN_KEY, authResponse.refreshToken);
    }
    if (authResponse.user) {
      store.setItem(USER_KEY, JSON.stringify(authResponse.user));
    }
  },
  setUser: (user) => {
    if (user) {
      const store = getStorageForWrite();
      store.setItem(USER_KEY, JSON.stringify(user));
    }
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

let refreshPromise = null;

async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise;

  const refreshToken = tokenStorage.getRefreshToken();
  if (!refreshToken) {
    throw new ApiError('Session expired', { status: 401, errorCode: 'NO_REFRESH_TOKEN' });
  }

  refreshPromise = (async () => {
    const res = await fetch(`${API_BASE}/api/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Request-ID': createRequestId(),
      },
      body: JSON.stringify({ refreshToken }),
    });

    const payload = await res.json().catch(() => null);
    if (!res.ok || !payload?.success || !payload?.data?.accessToken) {
      tokenStorage.clear();
      window.dispatchEvent(new CustomEvent('ayutrack:auth-expired'));
      throw new ApiError(payload?.message || 'Session expired. Please sign in again.', {
        status: res.status || 401,
        errorCode: payload?.errorCode || 'TOKEN_REFRESH_FAILED',
        requestId: payload?.requestId,
      });
    }

    tokenStorage.setSession(payload.data);
    return payload.data.accessToken;
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

export function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      qs.set(key, String(value));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    body,
    headers = {},
    skipAuth = false,
    _retried = false,
  } = options;

  const requestId = createRequestId();
  const requestHeaders = {
    'X-Request-ID': requestId,
    ...headers,
  };

  if (body !== undefined && !(body instanceof FormData)) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (!skipAuth) {
    const token = tokenStorage.getAccessToken();
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Unable to reach AyuTrack backend server. Check that Spring Boot is running on port 8080.', {
      status: 0,
      errorCode: 'NETWORK_ERROR',
      requestId,
    });
  }

  if (response.status === 401 && !skipAuth && !_retried && !path.startsWith('/api/auth/')) {
    try {
      await refreshAccessToken();
      return apiRequest(path, { ...options, _retried: true });
    } catch (refreshErr) {
      throw refreshErr;
    }
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') || contentType.includes('+json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null);

  if (!response.ok) {
    const errPayload = typeof payload === 'object' && payload !== null ? payload : {};
    throw new ApiError(errPayload.message || `Request failed (${response.status})`, {
      status: response.status,
      errorCode: errPayload.errorCode || 'HTTP_ERROR',
      fieldErrors: errPayload.fieldErrors || null,
      requestId: errPayload.requestId || response.headers.get('X-Request-ID') || requestId,
    });
  }

  if (typeof payload === 'object' && payload !== null && 'success' in payload && 'data' in payload) {
    return payload.data;
  }

  return payload;
}

export const apiClient = {
  get: (path, options) => apiRequest(path, { ...options, method: 'GET' }),
  post: (path, body, options) => apiRequest(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => apiRequest(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options) => apiRequest(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => apiRequest(path, { ...options, method: 'DELETE' }),
};
