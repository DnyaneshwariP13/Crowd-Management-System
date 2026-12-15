import { z } from 'zod';

/**
 * Verified Swagger request schema for POST /api/analytics/entry-exit
 */
export const entryExitRequestSchema = z.object({
  siteId: z.string().min(1),
  fromUtc: z.number().finite().nonnegative(),
  toUtc: z.number().finite().nonnegative(),
  pageSize: z.number().int().positive().default(50),
  pageNumber: z.number().int().positive().default(1),
});

export type EntryExitRequest = z.input<typeof entryExitRequestSchema>;

export const entryExitRecordSchema = z.object({
  personId: z.string(),
  personName: z.string(),
  gender: z.string().nullable().optional(),
  zoneId: z.string(),
  zoneName: z.string(),
  severity: z.string(),
  entryUtc: z.number(),
  entryLocal: z.string(),
  exitUtc: z.number().nullable(),
  exitLocal: z.string().nullable(),
  dwellMinutes: z.number().nullable(),
});

export const entryExitResponseSchema = z.object({
  siteId: z.string(),
  totalRecords: z.number(),
  totalPages: z.number(),
  pageNumber: z.number(),
  pageSize: z.number(),
  records: z.array(entryExitRecordSchema),
});

export type EntryExitRecord = z.infer<typeof entryExitRecordSchema>;
export type EntryExitResponse = z.infer<typeof entryExitResponseSchema>;
