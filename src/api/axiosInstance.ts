import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';

function resolveApiBaseUrl(): string {
  const configured = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '').trim();
  if (!configured) return '/api';
  if (configured.startsWith('/')) return configured.replace(/\/+$/, '') || '/api';

  try {
    const parsed = new URL(configured);
    const isLocalTarget =
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === '0.0.0.0';
    if (typeof window !== 'undefined' && isLocalTarget && parsed.origin !== window.location.origin) {
      // Ignore unreachable local backend URL (e.g. localhost:8080) when served from this app's origin
      return '/api';
    }
    return configured.replace(/\/+$/, '');
  } catch {
    return '/api';
  }
}

const API_BASE_URL = resolveApiBaseUrl();

const ACCESS_TOKEN_KEY = 'vk-admin-access';
const REFRESH_TOKEN_KEY = 'vk-admin-refresh';

export const tokenStore = {
  getAccess(): string | null {
    try {
      return sessionStorage.getItem(ACCESS_TOKEN_KEY);
    } catch {
      return null;
    }
  },
  getRefresh(): string | null {
    try {
      return sessionStorage.getItem(REFRESH_TOKEN_KEY);
    } catch {
      return null;
    }
  },
  setTokens(accessToken: string, refreshToken: string): void {
    try {
      sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    } catch {
      // Storage unavailable
    }
  },
  clear(): void {
    try {
      sessionStorage.removeItem(ACCESS_TOKEN_KEY);
      sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    } catch {
      // Storage unavailable
    }
  },
};

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: {
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenStore.getAccess();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshingPromise: Promise<string | null> | null = null;

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const status = error.response?.status;
    const isAuthRoute = original?.url?.includes('/auth/');
    if (status === 401 && original && !original._retry && !isAuthRoute) {
      const refreshToken = tokenStore.getRefresh();
      if (!refreshToken) {
        tokenStore.clear();
        return Promise.reject(error);
      }
      original._retry = true;
      if (!refreshingPromise) {
        refreshingPromise = axios
          .post<{ accessToken: string; refreshToken: string }>(`${API_BASE_URL}/auth/refresh`, {
            refreshToken,
          })
          .then((res) => {
            tokenStore.setTokens(res.data.accessToken, res.data.refreshToken);
            return res.data.accessToken;
          })
          .catch(() => {
            tokenStore.clear();
            return null;
          })
          .finally(() => {
            refreshingPromise = null;
          });
      }
      const nextToken = await refreshingPromise;
      if (nextToken) {
        original.headers.Authorization = `Bearer ${nextToken}`;
        return apiClient(original);
      }
    }
    return Promise.reject(error);
  }
);

export function extractApiError(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { error?: string; message?: string } | undefined;
    if (data?.error) return data.error;
    if (data?.message) return data.message;
    if (err.message) return err.message;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}
