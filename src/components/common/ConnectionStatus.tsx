import { cn } from '@/lib/utils';
import type { SocketConnectionStatus } from '@/features/realtime/socket.types';

export type SocketConnectionState = SocketConnectionStatus;

interface ConnectionStatusProps {
  status?: SocketConnectionStatus;
  isStale?: boolean;
  className?: string;
}

const STATUS_META: Record<
  SocketConnectionStatus,
  { label: string; dotClass: string; textClass: string }
> = {
  live: {
    label: 'Live',
    dotClass: 'bg-success',
    textClass: 'text-success',
  },
  connecting: {
    label: 'Connecting',
    dotClass: 'bg-warning',
    textClass: 'text-warning-foreground dark:text-warning',
  },
  reconnecting: {
    label: 'Reconnecting',
    dotClass: 'bg-warning',
    textClass: 'text-warning-foreground dark:text-warning',
  },
  disconnected: {
    label: 'Disconnected',
    dotClass: 'bg-muted-foreground',
    textClass: 'text-muted-foreground',
  },
  offline: {
    label: 'Offline',
    dotClass: 'bg-destructive',
    textClass: 'text-destructive',
  },
  stale: {
    label: 'Stale data',
    dotClass: 'bg-warning',
    textClass: 'text-warning-foreground dark:text-warning',
  },
  error: {
    label: 'Connection error',
    dotClass: 'bg-destructive',
    textClass: 'text-destructive',
  },
};

export function ConnectionStatus({
  status = 'disconnected',
  isStale = false,
  className,
}: ConnectionStatusProps) {
  const effectiveStatus: SocketConnectionStatus =
    isStale && status === 'disconnected' ? 'stale' : status;
  const meta = STATUS_META[effectiveStatus];

  return (
    <div
      role="status"
      aria-label={`Real-time connection status: ${meta.label}`}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border bg-background px-2.5 py-1 text-xs font-medium',
        className,
      )}
    >
      <span
        className={cn('h-2 w-2 rounded-full', meta.dotClass)}
        aria-hidden="true"
      />
      <span className={meta.textClass}>{meta.label}</span>
    </div>
  );
}
