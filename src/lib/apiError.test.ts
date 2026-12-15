import axios, { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  ApiClientError,
  normalizeApiError,
  shouldRetryQuery,
} from '@/lib/apiError';

function makeAxiosError(status: number | null, code = 'ERR_BAD_REQUEST') {
  const headers = new AxiosHeaders();
  return new AxiosError(
    'Request failed',
    code,
    { headers },
    undefined,
    status !== null
      ? {
          status,
          statusText: 'Error',
          headers,
          config: { headers },
          data: {},
        }
      : undefined,
  );
}

describe('normalizeApiError & shouldRetryQuery', () => {
  it('marks 401 and 403 as auth errors and non-retryable', () => {
    const err401 = normalizeApiError(makeAxiosError(401));
    expect(err401.isAuthError).toBe(true);
    expect(err401.isRetryable).toBe(false);
    expect(shouldRetryQuery(0, err401)).toBe(false);

    const err403 = normalizeApiError(makeAxiosError(403));
    expect(err403.isAuthError).toBe(true);
    expect(err403.isRetryable).toBe(false);
  });

  it('marks 400/404 as non-retryable and 500/429/network as retryable', () => {
    expect(normalizeApiError(makeAxiosError(400)).isRetryable).toBe(false);
    expect(normalizeApiError(makeAxiosError(404)).isRetryable).toBe(false);

    const err500 = makeAxiosError(500);
    expect(normalizeApiError(err500).isRetryable).toBe(true);
    expect(shouldRetryQuery(0, err500)).toBe(true);
    expect(shouldRetryQuery(1, err500)).toBe(true);
    expect(shouldRetryQuery(2, err500)).toBe(false);

    const err429 = makeAxiosError(429);
    expect(normalizeApiError(err429).isRetryable).toBe(true);

    const networkErr = makeAxiosError(null, 'ERR_NETWORK');
    expect(normalizeApiError(networkErr).isRetryable).toBe(true);
  });

  it('marks canceled requests as non-retryable', () => {
    const cancelErr = new axios.CanceledError('aborted');
    const normalized = normalizeApiError(cancelErr);
    expect(normalized.isCanceled).toBe(true);
    expect(normalized.isRetryable).toBe(false);
    expect(shouldRetryQuery(0, cancelErr)).toBe(false);
  });

  it('normalizes ZodError as SCHEMA_VALIDATION_ERROR and non-retryable', () => {
    const result = z.object({ id: z.string() }).safeParse({ id: 123 });
    expect(result.success).toBe(false);
    if (!result.success) {
      const normalized = normalizeApiError(result.error);
      expect(normalized.code).toBe('SCHEMA_VALIDATION_ERROR');
      expect(normalized.isRetryable).toBe(false);
    }
  });

  it('preserves ApiClientError instances', () => {
    const clientErr = new ApiClientError({
      status: 503,
      code: 'HTTP_503',
      message: 'Service unavailable',
      isAuthError: false,
      isRetryable: true,
      isCanceled: false,
    });
    expect(normalizeApiError(clientErr).status).toBe(503);
    expect(shouldRetryQuery(0, clientErr)).toBe(true);
  });
});
