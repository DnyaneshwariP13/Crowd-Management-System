import { z } from 'zod';

/**
 * Shared verified request body for:
 * - POST /api/analytics/dwell
 * - POST /api/analytics/footfall
 * - POST /api/analytics/occupancy
 * - POST /api/analytics/demographics
 */
export const analyticsRangeRequestSchema = z.object({
  siteId: z.string().min(1),
  fromUtc: z.number().finite().nonnegative(),
  toUtc: z.number().finite().nonnegative(),
});

export type AnalyticsRangeRequest = z.infer<typeof analyticsRangeRequestSchema>;

/**
 * Verified Swagger 200 schema for POST /api/analytics/footfall
 */
export const footfallResponseSchema = z.object({
  siteId: z.string(),
  fromUtc: z.number(),
  toUtc: z.number(),
  footfall: z.number().nullable().optional(),
});

export type FootfallResponse = z.infer<typeof footfallResponseSchema>;

/**
 * Verified Swagger 200 schema for POST /api/analytics/dwell
 */
export const dwellResponseSchema = z.object({
  siteId: z.string(),
  fromUtc: z.number(),
  toUtc: z.number(),
  avgDwellMinutes: z.number().nullable().optional(),
  dwellRecords: z.number().nullable().optional(),
});

export type DwellResponse = z.infer<typeof dwellResponseSchema>;

/**
 * Verified live 200 schema for POST /api/analytics/occupancy
 */
export const occupancyBucketSchema = z
  .object({
    utc: z.number(),
    local: z.string().optional(),
    avg: z.number().nullable(),
  })
  .passthrough();

export const occupancyResponseSchema = z.union([
  z.object({
    siteId: z.string().optional(),
    fromUtc: z.number().optional(),
    toUtc: z.number().optional(),
    timezone: z.string().optional(),
    buckets: z.array(occupancyBucketSchema),
  }),
  z.array(occupancyBucketSchema),
]);

/**
 * Verified live 200 schema for POST /api/analytics/demographics
 */
export const demographicsBucketSchema = z
  .object({
    utc: z.number(),
    local: z.string().optional(),
    male: z.number().nullable().optional(),
    female: z.number().nullable().optional(),
  })
  .passthrough();

export const demographicsResponseSchema = z.union([
  z.object({
    siteId: z.string().optional(),
    fromUtc: z.number().optional(),
    toUtc: z.number().optional(),
    timezone: z.string().optional(),
    buckets: z.array(demographicsBucketSchema),
  }),
  z.array(demographicsBucketSchema),
]);

export const unverifiedBucketResponseSchema = z.union([
  occupancyResponseSchema,
  demographicsResponseSchema,
  z.array(z.record(z.unknown())),
  z.record(z.unknown()),
]);

export type UnverifiedBucketResponse = z.infer<
  typeof unverifiedBucketResponseSchema
>;
