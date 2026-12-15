import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { RecentActivityPanel } from '@/features/realtime/components/RecentActivityPanel';
import { ZonePresencePanel } from '@/features/realtime/components/ZonePresencePanel';
import {
  resetRealtimeSyncTimers,
  syncAlertToCache,
  syncLiveOccupancyToCache,
} from '@/features/realtime/realtime-cache-sync';
import {
  parseAlertEvent,
  parseLiveOccupancyEvent,
} from '@/features/realtime/socket.schemas';
import { socketService } from '@/features/realtime/socket.service';
import {
  MAX_ALERT_HISTORY,
  useSocketStore,
} from '@/features/realtime/socket.store';
import { queryClient } from '@/lib/queryClient';
import { queryKeys } from '@/lib/queryKeys';
import { useAuthStore } from '@/stores/useAuthStore';

type EventHandler = (...args: unknown[]) => void;

const { mockSocket, mockIo } = vi.hoisted(() => {
  const listeners = new Map<string, Set<EventHandler>>();
  const ioListeners = new Map<string, Set<EventHandler>>();

  const emitLocal = (
    map: Map<string, Set<EventHandler>>,
    event: string,
    ...args: unknown[]
  ) => {
    map.get(event)?.forEach((fn) => fn(...args));
  };

  const socket = {
    connected: false,
    auth: {},
    connect: vi.fn(() => {
      socket.connected = true;
      emitLocal(listeners, 'connect');
    }),
    disconnect: vi.fn(() => {
      socket.connected = false;
      emitLocal(listeners, 'disconnect');
    }),
    on: vi.fn((event: string, fn: EventHandler) => {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event)!.add(fn);
    }),
    removeAllListeners: vi.fn(() => {
      listeners.clear();
    }),
    io: {
      on: vi.fn((event: string, fn: EventHandler) => {
        if (!ioListeners.has(event)) ioListeners.set(event, new Set());
        ioListeners.get(event)!.add(fn);
      }),
      off: vi.fn((event: string) => {
        ioListeners.delete(event);
      }),
      emitLocal: (event: string, ...args: unknown[]) =>
        emitLocal(ioListeners, event, ...args),
    },
    emitServerEvent: (event: string, ...args: unknown[]) =>
      emitLocal(listeners, event, ...args),
  };

  const ioFn = vi.fn(() => socket);
  return { mockSocket: socket, mockIo: ioFn };
});

vi.mock('socket.io-client', () => ({
  io: mockIo,
}));

describe('Phase 8: Socket schemas', () => {
  it('validates valid payloads (including backend field aliases) and rejects malformed payloads', () => {
    expect(
      parseLiveOccupancyEvent({
        siteId: 'SITE-1',
        occupancy: 42,
        timestampUtc: 1000,
      }),
    ).toMatchObject({ siteId: 'SITE-1', occupancy: 42 });

    expect(
      parseLiveOccupancyEvent({
        site: 'SITE-1',
        floor: 2,
        count: 19,
        utc: 1500,
      }),
    ).toMatchObject({
      siteId: 'SITE-1',
      floor: '2',
      occupancy: 19,
      timestampUtc: 1500,
    });

    expect(
      parseLiveOccupancyEvent({ occupancy: -5, timestampUtc: 1000 }),
    ).toBeNull();
    expect(parseLiveOccupancyEvent({ occupancy: 'bad' })).toBeNull();
    expect(parseLiveOccupancyEvent(null)).toBeNull();

    expect(
      parseAlertEvent({
        actionType: 'entry',
        site: 'SITE-1',
        zoneName: 'Gate A',
        severity: 'high',
        utc: 2000,
      }),
    ).toMatchObject({
      action: 'entry',
      siteId: 'SITE-1',
      severity: 'high',
      timestampUtc: 2000,
    });

    expect(parseAlertEvent({ action: '', timestampUtc: 2000 })).toBeNull();
  });
});

describe('Phase 8: Socket lifecycle, cache sync & burst handling', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryClient.clear();
    resetRealtimeSyncTimers();
    useSocketStore.getState().clearRealtimeState();
    useAuthStore.setState({
      token: null,
      isInitialized: true,
      sessionEndReason: null,
    });
  });

  afterEach(() => {
    socketService.disconnectAndReset();
    vi.useRealTimers();
  });

  it('manages single connection, Strict Mode ref-counting, and logout disconnect', () => {
    socketService.connect('jwt-1', { getActiveSiteId: () => 'SITE-1' });
    socketService.connect('jwt-1', { getActiveSiteId: () => 'SITE-1' });

    expect(mockIo).toHaveBeenCalledTimes(1);
    expect(useSocketStore.getState().status).toBe('live');

    // First Strict Mode unmount release should keep socket alive
    socketService.release();
    expect(mockSocket.disconnect).not.toHaveBeenCalled();

    // Logout triggers immediate teardown and state reset
    useAuthStore.getState().clearSession('logout');
    expect(mockSocket.removeAllListeners).toHaveBeenCalledTimes(1);
    expect(mockSocket.disconnect).toHaveBeenCalledTimes(1);
    expect(useSocketStore.getState().status).toBe('disconnected');
  });

  it('handles reconnection and invalidates REST snapshots without overwriting socket state', () => {
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    socketService.connect('jwt-1', { getActiveSiteId: () => 'SITE-1' });
    act(() => {
      mockSocket.emitServerEvent('live_occupancy', {
        siteId: 'SITE-1',
        occupancy: 88,
        timestampUtc: 5000,
      });
    });

    act(() => {
      mockSocket.io.emitLocal('reconnect_attempt');
    });
    expect(useSocketStore.getState().status).toBe('reconnecting');
    expect(useSocketStore.getState().isStale).toBe(true);
    expect(
      useSocketStore.getState().liveOccupancyBySite['SITE-1']?.occupancy,
    ).toBe(88);

    act(() => {
      mockSocket.io.emitLocal('reconnect');
    });
    expect(useSocketStore.getState().status).toBe('live');
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: queryKeys.analytics.all(),
    });
    expect(
      useSocketStore.getState().liveOccupancyBySite['SITE-1']?.occupancy,
    ).toBe(88);
  });

  it('enforces site/tenant isolation, buckets sync, zone presence, and out-of-order rejection', () => {
    const occKey = queryKeys.analytics.occupancy({
      siteId: 'SITE-1',
      fromUtc: 1000,
      toUtc: 2000,
    });
    queryClient.setQueryData(occKey, {
      siteId: 'SITE-1',
      fromUtc: 1000,
      toUtc: 2000,
      buckets: [],
    });

    // Different site -> ignored
    expect(
      syncLiveOccupancyToCache({
        event: { siteId: 'SITE-OTHER', occupancy: 99, timestampUtc: 3000 },
        activeSiteId: 'SITE-1',
      }),
    ).toBe(false);

    // Different tenant -> ignored
    expect(
      syncLiveOccupancyToCache({
        event: {
          tenantId: 'TENANT-B',
          siteId: 'SITE-1',
          occupancy: 99,
          timestampUtc: 3000,
        },
        activeSiteId: 'SITE-1',
        activeTenantId: 'TENANT-A',
      }),
    ).toBe(false);

    // Valid site-level event -> updates store & ECharts cache
    expect(
      syncLiveOccupancyToCache({
        event: {
          eventId: 'evt-1',
          siteId: 'SITE-1',
          occupancy: 50,
          timestampUtc: 3000,
        },
        activeSiteId: 'SITE-1',
      }),
    ).toBe(true);
    expect(queryClient.getQueryData(occKey)).toMatchObject({
      buckets: [{ utc: 3000, avg: 50 }],
    });

    // Duplicate eventId -> ignored
    expect(
      syncLiveOccupancyToCache({
        event: {
          eventId: 'evt-1',
          siteId: 'SITE-1',
          occupancy: 55,
          timestampUtc: 4000,
        },
        activeSiteId: 'SITE-1',
      }),
    ).toBe(false);

    // Out-of-order older timestamp -> ignored
    expect(
      syncLiveOccupancyToCache({
        event: {
          eventId: 'evt-2',
          siteId: 'SITE-1',
          occupancy: 10,
          timestampUtc: 2000,
        },
        activeSiteId: 'SITE-1',
      }),
    ).toBe(false);

    // Zone-level event -> updates liveOccupancyByZone but does NOT pollute site-level chart buckets
    expect(
      syncLiveOccupancyToCache({
        event: {
          eventId: 'evt-3',
          siteId: 'SITE-1',
          zoneId: 'ZONE-A',
          occupancy: 12,
          timestampUtc: 4000,
        },
        activeSiteId: 'SITE-1',
      }),
    ).toBe(true);
    expect(
      useSocketStore.getState().liveOccupancyByZone['SITE-1:ZONE-A']?.occupancy,
    ).toBe(12);
    expect(
      (queryClient.getQueryData(occKey) as { buckets: unknown[] }).buckets,
    ).toHaveLength(1);
  });

  it('throttles rapid alert bursts and caps alert history at 50', () => {
    vi.useFakeTimers();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    for (let i = 0; i < 65; i += 1) {
      syncAlertToCache({
        event: {
          eventId: `alert-${i}`,
          siteId: 'SITE-1',
          zoneName: 'Main Gate',
          action: i % 2 === 0 ? 'entry' : 'exit',
          severity: 'medium',
          timestampUtc: 10_000 + i,
        },
        activeSiteId: 'SITE-1',
      });
    }

    // Immediate burst should only trigger 1 invalidation + 1 trailing timer
    expect(invalidateSpy).toHaveBeenCalledTimes(1);
    expect(useSocketStore.getState().alerts).toHaveLength(MAX_ALERT_HISTORY);

    vi.advanceTimersByTime(2_100);
    expect(invalidateSpy).toHaveBeenCalledTimes(2);
  });

  it('renders RecentActivityPanel with alerts and stale indicator', () => {
    render(<RecentActivityPanel />);
    expect(screen.getByText(/no movement alerts yet/i)).toBeInTheDocument();

    act(() => {
      useSocketStore.getState().recordAlert({
        eventId: 'a-1',
        action: 'entry',
        siteId: 'SITE-1',
        zoneName: 'Lobby',
        severity: 'high',
        timestampUtc: Date.UTC(2026, 0, 1, 12, 0, 0),
      });
      useSocketStore.getState().setStatus('disconnected');
    });

    expect(screen.getByText('entry')).toBeInTheDocument();
    expect(screen.getByText(/Lobby/)).toBeInTheDocument();
    expect(screen.getByText('high')).toBeInTheDocument();
    expect(screen.getByText('Stale')).toBeInTheDocument();
  });

  it('renders ZonePresencePanel with zone occupancy and highlighted attention areas', () => {
    render(
      <ZonePresencePanel
        siteId="SITE-1"
        zones={[{ zoneId: 'Z-1', name: 'Luxury Wing', securityLevel: 'high' }]}
      />,
    );
    expect(
      screen.getByText(/no zone-level occupancy events yet/i),
    ).toBeInTheDocument();

    act(() => {
      useSocketStore.getState().recordLiveOccupancy('SITE-1', {
        siteId: 'SITE-1',
        zoneId: 'Z-1',
        occupancy: 34,
        timestampUtc: Date.UTC(2026, 0, 1, 12, 0, 0),
      });
      useSocketStore.getState().recordAlert({
        action: 'entry',
        siteId: 'SITE-1',
        zoneId: 'Z-1',
        zoneName: 'Luxury Wing',
        severity: 'high',
        timestampUtc: Date.UTC(2026, 0, 1, 12, 1, 0),
      });
    });

    expect(screen.getByText('Luxury Wing')).toBeInTheDocument();
    expect(screen.getByText('34')).toBeInTheDocument();
    expect(
      screen.getByText(/operator attention highlighted/i),
    ).toBeInTheDocument();
  });
});
