import { toast } from 'sonner';
import { queryClient } from '@/lib/queryClient';
import { queryKeys } from '@/lib/queryKeys';
import { useSocketStore } from '@/features/realtime/socket.store';
import type {
  AlertEvent,
  LiveOccupancyEvent,
} from '@/features/realtime/socket.types';

const INVALIDATION_THROTTLE_MS = 2_000;
let lastEntryInvalidationAt = 0;
let pendingInvalidationTimer: ReturnType<typeof setTimeout> | null = null;

export function resetRealtimeSyncTimers(): void {
  if (pendingInvalidationTimer) {
    clearTimeout(pendingInvalidationTimer);
    pendingInvalidationTimer = null;
  }
  lastEntryInvalidationAt = 0;
}

function matchesScope(
  event: { tenantId?: string; siteId?: string },
  activeSiteId: string | null,
  activeTenantId?: string | null,
): boolean {
  if (activeTenantId && event.tenantId && event.tenantId !== activeTenantId) {
    return false;
  }
  if (activeSiteId && event.siteId && event.siteId !== activeSiteId) {
    return false;
  }
  return true;
}

export function syncLiveOccupancyToCache(params: {
  event: LiveOccupancyEvent;
  activeSiteId: string | null;
  activeTenantId?: string | null;
}): boolean {
  const { event, activeSiteId, activeTenantId } = params;
  if (!matchesScope(event, activeSiteId, activeTenantId)) {
    return false;
  }

  const siteKey = event.siteId ?? activeSiteId;
  if (!siteKey) return false;

  const recorded = useSocketStore
    .getState()
    .recordLiveOccupancy(siteKey, event);
  if (!recorded) return false;

  // Only append site-level counts to site-level occupancy query caches;
  // never mix zone/floor-level events into site-level series.
  if (!event.zoneId && !event.floor) {
    queryClient.setQueriesData<unknown>(
      { queryKey: ['analytics', 'occupancy'] },
      (oldData: unknown) => {
        if (!oldData || typeof oldData !== 'object') return oldData;

        // Live backend returns { siteId, fromUtc, toUtc, timezone, buckets: [{ utc, local, avg }] }
        if (
          'buckets' in oldData &&
          Array.isArray((oldData as { buckets: unknown }).buckets)
        ) {
          const prev = oldData as {
            buckets: Array<Record<string, unknown>>;
            [k: string]: unknown;
          };
          return {
            ...prev,
            buckets: [
              ...prev.buckets,
              { utc: event.timestampUtc, avg: event.occupancy },
            ],
          };
        }

        // Legacy/adapted array cache shape
        if (Array.isArray(oldData)) {
          return [
            ...oldData,
            { timestampUtc: event.timestampUtc, occupancy: event.occupancy },
          ];
        }

        return oldData;
      },
    );
  }

  return true;
}

export function syncAlertToCache(params: {
  event: AlertEvent;
  activeSiteId: string | null;
  activeTenantId?: string | null;
}): boolean {
  const { event, activeSiteId, activeTenantId } = params;
  if (!matchesScope(event, activeSiteId, activeTenantId)) {
    return false;
  }

  const recorded = useSocketStore.getState().recordAlert(event);
  if (!recorded) return false;

  // Surface a non-intrusive toast only for high/critical alerts requiring attention
  const sev = event.severity?.toLowerCase();
  if (sev === 'high' || sev === 'critical') {
    const locationLabel = event.zoneName ?? event.zoneId ?? event.siteId ?? '';
    toast.warning(
      `${event.action.toUpperCase()} alert${locationLabel ? ` • ${locationLabel}` : ''}`,
      {
        description: `Severity: ${event.severity}`,
      },
    );
  }

  // Throttle entry-exit invalidations during event bursts
  const now = Date.now();
  const elapsed = now - lastEntryInvalidationAt;

  if (elapsed >= INVALIDATION_THROTTLE_MS) {
    lastEntryInvalidationAt = now;
    void queryClient.invalidateQueries({
      queryKey: ['analytics', 'entry-exit'],
    });
  } else if (!pendingInvalidationTimer) {
    pendingInvalidationTimer = setTimeout(() => {
      pendingInvalidationTimer = null;
      lastEntryInvalidationAt = Date.now();
      void queryClient.invalidateQueries({
        queryKey: ['analytics', 'entry-exit'],
      });
    }, INVALIDATION_THROTTLE_MS - elapsed);
  }

  return true;
}

export function syncSnapshotsOnReconnect(siteId: string | null): void {
  if (!siteId) return;
  // Invalidate REST snapshots on reconnect without overwriting newer socket state
  void queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all() });
}
