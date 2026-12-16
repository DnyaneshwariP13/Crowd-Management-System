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
  sparklineValues?: readonly number[];
  className?: string;
}

const SPARKLINE_STROKE: Record<MetricAccent, string> = {
  blue: 'stroke-blue-600 dark:stroke-blue-400',
  teal: 'stroke-teal-600 dark:stroke-teal-400',
  purple: 'stroke-purple-600 dark:stroke-purple-400',
};

function buildSparklinePoints(values: readonly number[]): string {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  return values
    .map((val, idx) => {
      const x = (idx / (values.length - 1)) * 100;
      const y = 22 - ((val - min) / span) * 18;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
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
  sparklineValues,
  className,
}: MetricCardProps) {
  const hasValue = value !== undefined && value !== null && value !== '';
  const hasSparkline =
    Array.isArray(sparklineValues) && sparklineValues.length >= 2;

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
            {hasSparkline && (
              <svg
                viewBox="0 0 100 24"
                preserveAspectRatio="none"
                className="mt-1 h-6 w-full overflow-visible"
                aria-hidden="true"
              >
                <polyline
                  fill="none"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={SPARKLINE_STROKE[accent]}
                  points={buildSparklinePoints(sparklineValues)}
                />
              </svg>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
