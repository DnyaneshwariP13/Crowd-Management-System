import type { ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { cn } from '@/lib/utils';

export type MetricAccent = 'blue' | 'teal' | 'purple';

const ACCENT_CLASSES: Record<MetricAccent, string> = {
  blue: 'bg-blue-500/10 text-blue-600 dark:bg-blue-400/15 dark:text-blue-400',
  teal: 'bg-teal-500/10 text-teal-600 dark:bg-teal-400/15 dark:text-teal-400',
  purple:
    'bg-purple-500/10 text-purple-600 dark:bg-purple-400/15 dark:text-purple-400',
};

interface MetricCardProps {
  title: string;
  value?: string | number | null;
  subtitle?: string;
  icon?: ReactNode;
  accent?: MetricAccent;
  badge?: ReactNode;
  loading?: boolean;
  emptyLabel?: string;
  className?: string;
}

export function MetricCard({
  title,
  value,
  subtitle,
  icon,
  accent = 'blue',
  badge,
  loading = false,
  emptyLabel = 'No data available',
  className,
}: MetricCardProps) {
  const hasValue = value !== undefined && value !== null && value !== '';

  return (
    <Card
      className={cn(
        'flex h-full flex-col justify-between shadow-surface-sm',
        className,
      )}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 p-5 pb-2 sm:p-6 sm:pb-2">
        <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {title}
        </CardTitle>
        {icon && (
          <span
            className={cn(
              'flex h-9 w-9 items-center justify-center rounded-lg',
              ACCENT_CLASSES[accent],
            )}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
      </CardHeader>
      <CardContent className="p-5 pt-1 sm:p-6 sm:pt-1">
        {loading ? (
          <div className="space-y-2.5 pt-1">
            <LoadingSkeleton className="h-9 w-28" />
            <LoadingSkeleton className="h-4 w-36" />
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <p
                className={cn(
                  'tabular-nums tracking-tight',
                  hasValue
                    ? 'text-[30px] font-semibold leading-none text-foreground sm:text-[34px]'
                    : 'text-sm font-normal text-muted-foreground',
                )}
              >
                {hasValue ? value : emptyLabel}
              </p>
              {badge}
            </div>
            {subtitle && (
              <p className="text-xs text-muted-foreground">{subtitle}</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
