import { z } from 'zod';

export const siteZoneSchema = z.object({
  zoneId: z.string().min(1),
  name: z.string().min(1),
  securityLevel: z.enum(['high', 'medium', 'low']),
});

export const siteSchema = z.object({
  siteId: z.string().min(1),
  name: z.string().min(1),
  timezone: z.string().min(1),
  country: z.string().min(1),
  city: z.string().min(1),
  zones: z.array(siteZoneSchema),
});

export const sitesListSchema = z.array(siteSchema);

export type SiteZone = z.infer<typeof siteZoneSchema>;
export type Site = z.infer<typeof siteSchema>;
