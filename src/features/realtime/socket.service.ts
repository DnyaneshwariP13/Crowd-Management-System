import { io, type Socket } from 'socket.io-client';
import { env } from '@/config/env';
import {
  resetRealtimeSyncTimers,
  syncAlertToCache,
  syncLiveOccupancyToCache,
  syncSnapshotsOnReconnect,
} from '@/features/realtime/realtime-cache-sync';
import {
  parseAlertEvent,
  parseLiveOccupancyEvent,
} from '@/features/realtime/socket.schemas';
import { useSocketStore } from '@/features/realtime/socket.store';
import { registerLogoutCleanup } from '@/stores/useAuthStore';

export interface RealtimeScopeContext {
  getActiveSiteId: () => string | null;
  getActiveTenantId?: () => string | null;
}

class SocketService {
  private socket: Socket | null = null;
  private refCount = 0;
  private context: RealtimeScopeContext = {
    getActiveSiteId: () => null,
  };

  constructor() {
    registerLogoutCleanup(() => {
      this.disconnectAndReset();
    });
  }

  public connect(token: string, context: RealtimeScopeContext): void {
    this.refCount += 1;
    this.context = context;

    if (this.socket) {
      if (!this.socket.connected) {
        useSocketStore.getState().setStatus('connecting');
        this.socket.auth = { token };
        this.socket.connect();
      }
      return;
    }

    const store = useSocketStore.getState();
    store.setStatus('connecting');

    const socket = io(env.VITE_SOCKET_URL, {
      path: env.VITE_SOCKET_PATH,
      transports: ['polling', 'websocket'],
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1_000,
      reconnectionDelayMax: 15_000,
      timeout: 10_000,
      auth: { token },
    });

    this.attachListeners(socket);
    this.socket = socket;
    socket.connect();
  }

  public release(): void {
    this.refCount = Math.max(0, this.refCount - 1);
    if (this.refCount === 0) {
      this.teardownSocket();
    }
  }

  public disconnectAndReset(): void {
    this.refCount = 0;
    this.teardownSocket();
    resetRealtimeSyncTimers();
    useSocketStore.getState().clearRealtimeState();
  }

  private teardownSocket(): void {
    if (!this.socket) return;
    this.socket.removeAllListeners();
    this.socket.io.off('reconnect_attempt');
    this.socket.io.off('reconnect');
    this.socket.disconnect();
    this.socket = null;
    useSocketStore.getState().setStatus('disconnected');
  }

  private attachListeners(socket: Socket): void {
    socket.on('connect', () => {
      useSocketStore.getState().setStatus('live');
    });

    socket.on('disconnect', () => {
      const offline =
        typeof navigator !== 'undefined' && navigator.onLine === false;
      useSocketStore.getState().setStatus(offline ? 'offline' : 'disconnected');
    });

    socket.on('connect_error', () => {
      const offline =
        typeof navigator !== 'undefined' && navigator.onLine === false;
      useSocketStore.getState().setStatus(offline ? 'offline' : 'error');
    });

    socket.io.on('reconnect_attempt', () => {
      useSocketStore.getState().setStatus('reconnecting');
    });

    socket.io.on('reconnect', () => {
      useSocketStore.getState().setStatus('live');
      syncSnapshotsOnReconnect(this.context.getActiveSiteId());
    });

    socket.on('live_occupancy', (payload: unknown) => {
      const parsed = parseLiveOccupancyEvent(payload);
      if (!parsed) return;

      syncLiveOccupancyToCache({
        event: parsed,
        activeSiteId: this.context.getActiveSiteId(),
        activeTenantId: this.context.getActiveTenantId?.() ?? null,
      });
    });

    socket.on('alert', (payload: unknown) => {
      const parsed = parseAlertEvent(payload);
      if (!parsed) return;

      syncAlertToCache({
        event: parsed,
        activeSiteId: this.context.getActiveSiteId(),
        activeTenantId: this.context.getActiveTenantId?.() ?? null,
      });
    });
  }
}

export const socketService = new SocketService();
