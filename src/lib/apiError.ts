import axios from 'axios';
import { ZodError } from 'zod';

export interface NormalizedApiError {
  status: number | null;
  code: string;
  message: string;
  isAuthError: boolean;
  isRetryable: boolean;
  isCanceled: boolean;
}

export class ApiClientError extends Error {
  public readonly status: number | null;
  public readonly code: string;
  public readonly isAuthError: boolean;
  public readonly isRetryable: boolean;
  public readonly isCanceled: boolean;

  constructor(normalized: NormalizedApiError) {
    super(normalized.message);
    this.name = 'ApiClientError';
    this.status = normalized.status;
    this.code = normalized.code;
    this.isAuthError = normalized.isAuthError;
    this.isRetryable = normalized.isRetryable;
    this.isCanceled = normalized.isCanceled;
  }
}

const NON_RETRYABLE_STATUSES = new Set([400, 401, 403, 404, 409, 422]);

export function normalizeApiError(error: unknown): NormalizedApiError {
  if (error instanceof ApiClientError) {
    return {
      status: error.status,
      code: error.code,
      message: error.message,
      isAuthError: error.isAuthError,
      isRetryable: error.isRetryable,
      isCanceled: error.isCanceled,
    };
  }

  if (error instanceof ZodError) {
    return {
      status: null,
      code: 'SCHEMA_VALIDATION_ERROR',
      message: 'Received an unexpected response format from the server.',
      isAuthError: false,
      isRetryable: false,
      isCanceled: false,
    };
  }

  if (axios.isCancel(error)) {
    return {
      status: null,
      code: 'REQUEST_CANCELED',
      message: 'Request was canceled.',
      isAuthError: false,
      isRetryable: false,
      isCanceled: true,
    };
  }

  if (axios.isAxiosError(error)) {
    if (error.code === 'ERR_CANCELED') {
      return {
        status: null,
        code: 'REQUEST_CANCELED',
        message: 'Request was canceled.',
        isAuthError: false,
        isRetryable: false,
        isCanceled: true,
      };
    }

    const status = error.response?.status ?? null;
    const isAuthError = status === 401 || status === 403;
    const isRetryable =
      status === null ||
      (!NON_RETRYABLE_STATUSES.has(status) && status >= 500) ||
      status === 429;

    const serverMsg = extractSafeServerMessage(error.response?.data);
    const message =
      serverMsg ??
      (status === 401
        ? 'Authentication required. Please sign in.'
        : status === 403
          ? 'You do not have permission to perform this action.'
          : status === 404
            ? 'Requested resource was not found.'
            : status === null
              ? 'Network error. Unable to reach the server.'
              : 'Request failed. Please try again.');

    return {
      status,
      code: error.code ?? (status ? `HTTP_${status}` : 'NETWORK_ERROR'),
      message,
      isAuthError,
      isRetryable,
      isCanceled: false,
    };
  }

  return {
    status: null,
    code: 'UNKNOWN_ERROR',
    message: 'An unexpected error occurred.',
    isAuthError: false,
    isRetryable: false,
    isCanceled: false,
  };
}

function extractSafeServerMessage(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null;
  const record = data as Record<string, unknown>;
  if (typeof record.errorMessage === 'string' && record.errorMessage.trim()) {
    return record.errorMessage.trim();
  }
  return null;
}

export function shouldRetryQuery(
  failureCount: number,
  error: unknown,
): boolean {
  if (failureCount >= 2) return false;
  const normalized = normalizeApiError(error);
  if (normalized.isCanceled || normalized.isAuthError) return false;
  return normalized.isRetryable;
}
