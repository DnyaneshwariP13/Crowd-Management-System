import { z } from 'zod';

/**
 * Verified Swagger request contract for POST /api/auth/login:
 * { email: string, password: string }
 */
export const loginRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export type LoginRequest = z.infer<typeof loginRequestSchema>;

/**
 * Verified live response contract for POST /api/auth/login (200 OK):
 * { token: string }
 */
export const loginResponseSchema = z.object({
  token: z.string().min(1),
});

export function extractBearerToken(payload: unknown): string | null {
  const parsed = loginResponseSchema.safeParse(payload);
  return parsed.success ? parsed.data.token.trim() : null;
}
