import { z } from 'zod';

const envSchema = z.object({
  VITE_APP_NAME: z.string().min(1).default('CrowdSense'),
  VITE_API_BASE_URL: z
    .string()
    .url()
    .default('https://hiring-dev.internal.kloudspot.com/api'),
  VITE_SOCKET_URL: z
    .string()
    .url()
    .default('https://hiring-dev.internal.kloudspot.com'),
  VITE_SOCKET_PATH: z.string().min(1).default('/socket.io/'),
});

export type AppEnv = z.infer<typeof envSchema>;

export function parseEnv(
  rawEnv: Record<string, unknown>,
  requireTls = false,
): AppEnv {
  const parsed = envSchema.safeParse({
    VITE_APP_NAME: rawEnv.VITE_APP_NAME || undefined,
    VITE_API_BASE_URL: rawEnv.VITE_API_BASE_URL || undefined,
    VITE_SOCKET_URL: rawEnv.VITE_SOCKET_URL || undefined,
    VITE_SOCKET_PATH: rawEnv.VITE_SOCKET_PATH || undefined,
  });

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${issues}`);
  }

  if (requireTls) {
    if (!parsed.data.VITE_API_BASE_URL.startsWith('https://')) {
      throw new Error(
        'Invalid environment configuration: VITE_API_BASE_URL must use https:// in production.',
      );
    }
    if (
      !parsed.data.VITE_SOCKET_URL.startsWith('https://') &&
      !parsed.data.VITE_SOCKET_URL.startsWith('wss://')
    ) {
      throw new Error(
        'Invalid environment configuration: VITE_SOCKET_URL must use https:// or wss:// in production.',
      );
    }
  }

  return parsed.data;
}

export const env: AppEnv = parseEnv(import.meta.env, import.meta.env.PROD);
