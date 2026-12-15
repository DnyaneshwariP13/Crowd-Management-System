import { describe, expect, it } from 'vitest';
import { parseEnv } from '@/config/env';

describe('parseEnv', () => {
  it('applies default values when env vars are omitted', () => {
    const parsed = parseEnv({});
    expect(parsed.VITE_APP_NAME).toBe('CrowdSense');
    expect(parsed.VITE_API_BASE_URL).toBe(
      'https://hiring-dev.internal.kloudspot.com/api',
    );
    expect(parsed.VITE_SOCKET_URL).toBe(
      'https://hiring-dev.internal.kloudspot.com',
    );
    expect(parsed.VITE_SOCKET_PATH).toBe('/socket.io/');
  });

  it('accepts valid custom environment variables', () => {
    const parsed = parseEnv({
      VITE_APP_NAME: 'Kloudspot Crowd Ops',
      VITE_API_BASE_URL: 'https://example.com/api',
      VITE_SOCKET_URL: 'https://example.com',
      VITE_SOCKET_PATH: '/ws/',
    });
    expect(parsed.VITE_APP_NAME).toBe('Kloudspot Crowd Ops');
    expect(parsed.VITE_API_BASE_URL).toBe('https://example.com/api');
    expect(parsed.VITE_SOCKET_URL).toBe('https://example.com');
    expect(parsed.VITE_SOCKET_PATH).toBe('/ws/');
  });

  it('throws on invalid URL values', () => {
    expect(() =>
      parseEnv({
        VITE_API_BASE_URL: 'not-a-valid-url',
      }),
    ).toThrow(/Invalid environment configuration/);
  });

  it('requires https/wss in production when requireTls is enabled', () => {
    expect(() =>
      parseEnv({ VITE_API_BASE_URL: 'http://example.com/api' }, true),
    ).toThrow(/must use https:\/\//);

    expect(() =>
      parseEnv({ VITE_SOCKET_URL: 'ws://example.com' }, true),
    ).toThrow(/must use https:\/\/ or wss:\/\//);
  });
});
