import { useEffect } from 'react';
import { socketService } from '@/features/realtime/socket.service';
import { useSocketStore } from '@/features/realtime/socket.store';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { useAuthStore } from '@/stores/useAuthStore';
import { useDashboardStore } from '@/stores/useDashboardStore';

export function useRealtime() {
  const token = useAuthStore((state) => state.token);
  const isOnline = useOnlineStatus();
  const status = useSocketStore((state) => state.status);
  const isStale = useSocketStore((state) => state.isStale);
  const lastReceivedAt = useSocketStore((state) => state.lastReceivedAt);

  useEffect(() => {
    if (!token) {
      socketService.disconnectAndReset();
      return;
    }

    if (!isOnline) {
      useSocketStore.getState().setStatus('offline');
      return;
    }

    socketService.connect(token, {
      getActiveSiteId: () => useDashboardStore.getState().selectedSiteId,
    });

    return () => {
      socketService.release();
    };
  }, [token, isOnline]);

  return {
    status: !isOnline ? 'offline' : status,
    isStale,
    lastReceivedAt,
  };
}
