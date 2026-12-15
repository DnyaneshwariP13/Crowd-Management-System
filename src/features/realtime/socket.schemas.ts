import { z } from 'zod';
import type {
  AlertEvent,
  LiveOccupancyEvent,
} from '@/features/realtime/socket.types';

const rawLiveOccupancySchema = z
  .object({
    eventId: z.string().min(1).optional(),
    tenantId: z.string().min(1).optional(),
    siteId: z.string().min(1).optional(),
    site: z.string().min(1).optional(),
    zoneId: z.string().min(1).optional(),
    zone: z.string().min(1).optional(),
    zoneName: z.string().min(1).optional(),
    floor: z.union([z.string().min(1), z.number()]).optional(),
    occupancy: z.number().finite().nonnegative().optional(),
    count: z.number().finite().nonnegative().optional(),
    value: z.number().finite().nonnegative().optional(),
    liveOccupancy: z.number().finite().nonnegative().optional(),
    timestampUtc: z.number().finite().positive().optional(),
    utc: z.number().finite().positive().optional(),
    timestamp: z.union([z.number().finite().positive(), z.string()]).optional(),
  })
  .passthrough();

const rawAlertSchema = z
  .object({
    eventId: z.string().min(1).optional(),
    tenantId: z.string().min(1).optional(),
    siteId: z.string().min(1).optional(),
    site: z.string().min(1).optional(),
    zoneId: z.string().min(1).optional(),
    zone: z.string().min(1).optional(),
    zoneName: z.string().min(1).optional(),
    action: z.string().trim().min(1).optional(),
    actionType: z.string().trim().min(1).optional(),
    type: z.string().trim().min(1).optional(),
    severity: z.string().min(1).optional(),
    personName: z.string().min(1).optional(),
    timestampUtc: z.number().finite().positive().optional(),
    utc: z.number().finite().positive().optional(),
    timestamp: z.union([z.number().finite().positive(), z.string()]).optional(),
  })
  .passthrough();

function resolveTimestamp(raw: {
  timestampUtc?: number;
  utc?: number;
  timestamp?: number | string;
}): number | null {
  if (typeof raw.timestampUtc === 'number') return raw.timestampUtc;
  if (typeof raw.utc === 'number') return raw.utc;
  if (typeof raw.timestamp === 'number') return raw.timestamp;
  if (typeof raw.timestamp === 'string') {
    const parsed = Date.parse(raw.timestamp);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

export function parseLiveOccupancyEvent(
  payload: unknown,
): LiveOccupancyEvent | null {
  const result = rawLiveOccupancySchema.safeParse(payload);
  if (!result.success) return null;

  const data = result.data;
  const occupancy =
    data.occupancy ?? data.liveOccupancy ?? data.count ?? data.value;
  if (typeof occupancy !== 'number' || !Number.isFinite(occupancy)) {
    return null;
  }

  const timestampUtc = resolveTimestamp(data);
  if (timestampUtc === null) {
    return null;
  }

  return {
    eventId: data.eventId,
    tenantId: data.tenantId,
    siteId: data.siteId ?? data.site,
    zoneId: data.zoneId ?? data.zone,
    zoneName: data.zoneName,
    floor: data.floor !== undefined ? String(data.floor) : undefined,
    occupancy,
    timestampUtc,
  };
}

export function parseAlertEvent(payload: unknown): AlertEvent | null {
  const result = rawAlertSchema.safeParse(payload);
  if (!result.success) return null;

  const data = result.data;
  const action = data.action ?? data.actionType ?? data.type;
  if (!action) return null;

  const timestampUtc = resolveTimestamp(data);
  if (timestampUtc === null) return null;

  return {
    eventId: data.eventId,
    tenantId: data.tenantId,
    siteId: data.siteId ?? data.site,
    zoneId: data.zoneId ?? data.zone,
    zoneName: data.zoneName,
    action,
    severity: data.severity,
    personName: data.personName,
    timestampUtc,
  };
}
