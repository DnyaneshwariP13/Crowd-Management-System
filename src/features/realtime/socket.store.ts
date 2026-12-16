import { create } from 'zustand';
import type {
  AlertEvent,
  LiveOccupancyEvent,
  SocketConnectionStatus,
} from '@/features/realtime/socket.types';

export const MAX_ALERT_HISTORY = 50;

export interface LiveOccupancySnapshot {
  occupancy: number;
  timestampUtc: number;
  zoneId?: string;
  floor?: string;
  eventId?: string;
}

export interface ZoneOccupancySnapshot {
  siteId: string;
  zoneId: string;
  zoneName?: string;
  floor?: string;
  occupancy: number;
  timestampUtc: number;
}

export interface ZoneAttentionAlert {
  zoneKey: string;
  siteId?: string;
  zoneId?: string;
  zoneName?: string;
  severity: string;
  action: string;
  timestampUtc: number;
}

interface SocketStoreState {
  status: SocketConnectionStatus;
  isStale: boolean;
  lastReceivedAt: number | null;
  liveOccupancyBySite: Record<string, LiveOccupancySnapshot>;
  liveOccupancyByZone: Record<string, ZoneOccupancySnapshot>;
  attentionZones: Record<string, ZoneAttentionAlert>;
  alerts: AlertEvent[];
  seenEventIds: string[];
  setStatus: (status: SocketConnectionStatus) => void;
  recordLiveOccupancy: (siteKey: string, event: LiveOccupancyEvent) => boolean;
  recordAlert: (event: AlertEvent) => boolean;
  clearAlerts: () => void;
  clearRealtimeState: () => void;
}

function makeAlertDedupeKey(event: AlertEvent): string {
  if (event.eventId) return `id:${event.eventId}`;
  return `${event.action}:${event.siteId ?? ''}:${event.zoneId ?? ''}:${event.timestampUtc}`;
}

export const useSocketStore = create<SocketStoreState>((set, get) => ({
  status: 'disconnected',
  isStale: false,
  lastReceivedAt: null,
  liveOccupancyBySite: {},
  liveOccupancyByZone: {},
  attentionZones: {},
  alerts: [],
  seenEventIds: [],

  setStatus: (status) =>
    set((state) => {
      const hasCachedData =
        state.lastReceivedAt !== null ||
        Object.keys(state.liveOccupancyBySite).length > 0 ||
        Object.keys(state.liveOccupancyByZone).length > 0;
      const isStale =
        status === 'stale' ||
        (hasCachedData &&
          (status === 'disconnected' ||
            status === 'offline' ||
            status === 'reconnecting' ||
            status === 'error'));

      return { status, isStale };
    }),

  recordLiveOccupancy: (siteKey, event) => {
    const state = get();
    if (event.eventId && state.seenEventIds.includes(event.eventId)) {
      return false;
    }

    const zoneScope = event.zoneId ?? event.floor;
    if (zoneScope) {
      const zoneKey = `${siteKey}:${zoneScope}`;
      const existingZone = state.liveOccupancyByZone[zoneKey];
      if (existingZone && event.timestampUtc < existingZone.timestampUtc) {
        return false;
      }

      set((prev) => ({
        isStale: false,
        lastReceivedAt: Math.max(prev.lastReceivedAt ?? 0, event.timestampUtc),
        seenEventIds: event.eventId
          ? [
              ...prev.seenEventIds.slice(-(MAX_ALERT_HISTORY * 2 - 1)),
              event.eventId,
            ]
          : prev.seenEventIds,
        liveOccupancyByZone: {
          ...prev.liveOccupancyByZone,
          [zoneKey]: {
            siteId: siteKey,
            zoneId: zoneScope,
            zoneName: event.zoneName,
            floor: event.floor,
            occupancy: event.occupancy,
            timestampUtc: event.timestampUtc,
          },
        },
      }));
      return true;
    }

    const existing = state.liveOccupancyBySite[siteKey];
    if (existing && event.timestampUtc < existing.timestampUtc) {
      return false;
    }

    set((prev) => ({
      isStale: false,
      lastReceivedAt: Math.max(prev.lastReceivedAt ?? 0, event.timestampUtc),
      seenEventIds: event.eventId
        ? [
            ...prev.seenEventIds.slice(-(MAX_ALERT_HISTORY * 2 - 1)),
            event.eventId,
          ]
        : prev.seenEventIds,
      liveOccupancyBySite: {
        ...prev.liveOccupancyBySite,
        [siteKey]: {
          occupancy: event.occupancy,
          timestampUtc: event.timestampUtc,
          zoneId: event.zoneId,
          floor: event.floor,
          eventId: event.eventId,
        },
      },
    }));
    return true;
  },

  recordAlert: (event) => {
    const state = get();
    const dedupeKey = makeAlertDedupeKey(event);
    if (state.seenEventIds.includes(dedupeKey)) {
      return false;
    }

    const sev = event.severity?.toLowerCase();
    const zoneIdentifier = event.zoneId ?? event.zoneName;
    const isHighAttention =
      Boolean(zoneIdentifier) && (sev === 'high' || sev === 'critical');

    set((prev) => {
      const nextAttention = { ...prev.attentionZones };
      if (isHighAttention && zoneIdentifier) {
        const zKey = `${event.siteId ?? 'global'}:${zoneIdentifier}`;
        nextAttention[zKey] = {
          zoneKey: zKey,
          siteId: event.siteId,
          zoneId: event.zoneId,
          zoneName: event.zoneName,
          severity: event.severity!,
          action: event.action,
          timestampUtc: event.timestampUtc,
        };
      }

      return {
        isStale: false,
        lastReceivedAt: Math.max(prev.lastReceivedAt ?? 0, event.timestampUtc),
        seenEventIds: [
          ...prev.seenEventIds.slice(-(MAX_ALERT_HISTORY * 2 - 1)),
          dedupeKey,
        ],
        attentionZones: nextAttention,
        alerts: [event, ...prev.alerts].slice(0, MAX_ALERT_HISTORY),
      };
    });
    return true;
  },

  clearAlerts: () => set({ alerts: [], attentionZones: {} }),

  clearRealtimeState: () =>
    set({
      status: 'disconnected',
      isStale: false,
      lastReceivedAt: null,
      liveOccupancyBySite: {},
      liveOccupancyByZone: {},
      attentionZones: {},
      alerts: [],
      seenEventIds: [],
    }),
}));
