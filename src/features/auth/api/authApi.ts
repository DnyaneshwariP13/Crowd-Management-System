import axios from 'axios';
import { ApiClientError } from '@/lib/apiError';
import { apiClient } from '@/lib/axios';
import {
  extractBearerToken,
  type LoginRequest,
} from '@/features/auth/schemas/authSchema';

export interface LoginResult {
  token: string;
}

export async function loginWithCredentials(
  payload: LoginRequest,
): Promise<LoginResult> {
  const response = await apiClient.post<unknown>('/auth/login', payload);
  const token = extractBearerToken(response.data);

  if (!token) {
    throw new Error('Authentication response did not include a valid token.');
  }

  return { token };
}

export function getSafeAuthErrorMessage(error: unknown): string {
  const status =
    error instanceof ApiClientError
      ? error.status
      : axios.isAxiosError(error)
        ? (error.response?.status ?? null)
        : null;

  if (status === 401) {
    return 'Invalid email or password. Please try again.';
  }
  if (status === 429) {
    return 'Too many sign-in attempts. Please wait a moment and try again.';
  }
  if (error instanceof ApiClientError && status === null) {
    return 'Unable to reach the authentication service. Check your connection.';
  }
  if (axios.isAxiosError(error) && !error.response) {
    return 'Unable to reach the authentication service. Check your connection.';
  }
  if (error instanceof Error && error.message.includes('valid token')) {
    return 'Authentication succeeded, but the session token format was unrecognized.';
  }
  if (status !== null) {
    return 'Sign-in failed. Please try again.';
  }

  return 'An unexpected error occurred during sign-in.';
}
