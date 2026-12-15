export { RecentActivityPanel } from '@/features/realtime/components/RecentActivityPanel';
export { ZonePresencePanel } from '@/features/realtime/components/ZonePresencePanel';
export { socketService } from '@/features/realtime/socket.service';
export { useSocketStore } from '@/features/realtime/socket.store';
export { useRealtime } from '@/features/realtime/useRealtime';
export type {
  AlertEvent,
  LiveOccupancyEvent,
  SocketConnectionStatus,
} from '@/features/realtime/socket.types';
