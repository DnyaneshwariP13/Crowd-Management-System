import { WifiOff } from 'lucide-react';
import { cn } from '@/lib/utils';

interface OfflineBannerProps {
  isOffline: boolean;
  className?: string;
}

export function OfflineBanner({ isOffline, className }: OfflineBannerProps) {
  if (!isOffline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex items-center justify-center gap-2 border-b border-warning/30 bg-warning/15 px-4 py-2 text-xs font-medium text-warning-foreground dark:text-warning',
        className,
      )}
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>
        You are currently offline. Live updates are paused until connectivity is
        restored.
      </span>
    </div>
  );
}
