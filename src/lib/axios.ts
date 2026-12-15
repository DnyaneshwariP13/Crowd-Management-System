import axios from 'axios';
import { env } from '@/config/env';
import { ApiClientError, normalizeApiError } from '@/lib/apiError';
import { useAuthStore } from '@/stores/useAuthStore';

export const apiClient = axios.create({
  baseURL: env.VITE_API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15_000,
});

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    if (import.meta.env.DEV) {
      console.debug(
        `[API] ${response.config.method?.toUpperCase() ?? 'GET'} ${response.config.url ?? ''} -> ${response.status}`,
      );
    }
    return response;
  },
  (error: unknown) => {
    const normalized = normalizeApiError(error);

    if (axios.isAxiosError(error)) {
      const requestUrl = error.config?.url ?? '';
      const isLoginRequest = requestUrl.includes('/auth/login');

      if (import.meta.env.DEV && !normalized.isCanceled) {
        console.debug(
          `[API] ${error.config?.method?.toUpperCase() ?? 'REQ'} ${requestUrl} -> ${normalized.status ?? normalized.code}`,
        );
      }

      if (normalized.status === 401 && !isLoginRequest) {
        const { token, clearSession } = useAuthStore.getState();
        if (token) {
          clearSession('expired');
        }
      }
    }

    return Promise.reject(new ApiClientError(normalized));
  },
);
