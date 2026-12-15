import { format } from 'date-fns';
import { Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LastUpdatedProps {
  timestamp?: number | Date | null;
  className?: string;
}

export function LastUpdated({ timestamp = null, className }: LastUpdatedProps) {
  const formatted =
    timestamp !== null && timestamp !== undefined
      ? `Updated ${format(timestamp, 'HH:mm:ss')}`
      : 'Not synced yet';

  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums',
        className,
      )}
    >
      <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{formatted}</span>
    </div>
  );
}
