import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export type StatusTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

interface StatusBadgeProps {
  label: string;
  tone?: StatusTone;
  withDot?: boolean;
  className?: string;
}

const TONE_TO_VARIANT: Record<
  StatusTone,
  'secondary' | 'success' | 'warning' | 'destructive' | 'info'
> = {
  neutral: 'secondary',
  success: 'success',
  warning: 'warning',
  danger: 'destructive',
  info: 'info',
};

const TONE_TO_DOT: Record<StatusTone, string> = {
  neutral: 'bg-muted-foreground',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-destructive',
  info: 'bg-info',
};

export function StatusBadge({
  label,
  tone = 'neutral',
  withDot = true,
  className,
}: StatusBadgeProps) {
  return (
    <Badge variant={TONE_TO_VARIANT[tone]} className={cn('gap-1.5', className)}>
      {withDot && (
        <span
          className={cn('h-1.5 w-1.5 rounded-full', TONE_TO_DOT[tone])}
          aria-hidden="true"
        />
      )}
      <span>{label}</span>
    </Badge>
  );
}
