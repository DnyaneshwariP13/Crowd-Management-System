import { useMemo, useRef } from 'react';
import { BaseChart } from '@/components/charts/BaseChart';
import { ChartContainer } from '@/components/charts/ChartContainer';
import { buildTodayVsYesterdayOption } from '@/components/charts/chart-utils';
import type {
  BaseChartHandle,
  TimeSeriesPoint,
} from '@/components/charts/chart-types';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useTheme } from '@/hooks/useTheme';

interface TodayVsYesterdayChartProps {
  todayPoints: readonly TimeSeriesPoint[];
  yesterdayPoints: readonly TimeSeriesPoint[];
  todayFootfall: number | null;
  yesterdayFootfall: number | null;
  timezone?: string;
  loading?: boolean;
  error?: string | null;
  lastUpdated?: number | null;
  onRetry?: () => void;
  className?: string;
}

export function TodayVsYesterdayChart({
  todayPoints,
  yesterdayPoints,
  todayFootfall,
  yesterdayFootfall,
  timezone = 'UTC',
  loading = false,
  error = null,
  lastUpdated,
  onRetry,
  className,
}: TodayVsYesterdayChartProps) {
  const { resolvedTheme } = useTheme();
  const reducedMotion = useReducedMotion();
  const chartRef = useRef<BaseChartHandle | null>(null);

  const hasTodayData = todayPoints.some((p) => p.value !== null);
  const hasYesterdayData = yesterdayPoints.some((p) => p.value !== null);
  const hasData = hasTodayData || hasYesterdayData;

  const comparisonSummary = useMemo(() => {
    if (
      todayFootfall === null ||
      yesterdayFootfall === null ||
      yesterdayFootfall === 0
    ) {
      return null;
    }
    const diff = todayFootfall - yesterdayFootfall;
    const pct = Math.round((diff / yesterdayFootfall) * 100);
    if (pct > 0) {
      return {
        label: `Busier (+${pct}% footfall vs. yesterday)`,
        tone: 'warning' as const,
      };
    }
    if (pct < 0) {
      return {
        label: `Quieter (${pct}% footfall vs. yesterday)`,
        tone: 'info' as const,
      };
    }
    return {
      label: 'Same footfall as yesterday',
      tone: 'neutral' as const,
    };
  }, [todayFootfall, yesterdayFootfall]);

  const option = useMemo(
    () =>
      buildTodayVsYesterdayOption({
        todayPoints,
        yesterdayPoints,
        timezone,
        theme: resolvedTheme,
        reducedMotion,
      }),
    [todayPoints, yesterdayPoints, timezone, resolvedTheme, reducedMotion],
  );

  return (
    <ChartContainer
      title="Today vs. Yesterday"
      description={
        todayFootfall !== null && yesterdayFootfall !== null
          ? `Footfall: ${Math.round(todayFootfall).toLocaleString()} today vs. ${Math.round(yesterdayFootfall).toLocaleString()} yesterday${
              !hasYesterdayData
                ? ' (no hourly occupancy buckets yesterday)'
                : ''
            }`
          : 'Hourly occupancy comparison (Today vs. full yesterday UTC day).'
      }
      lastUpdated={lastUpdated}
      hasInteractiveData={hasData}
      actions={
        comparisonSummary ? (
          <StatusBadge
            label={comparisonSummary.label}
            tone={comparisonSummary.tone}
          />
        ) : undefined
      }
      onDownloadPng={() =>
        chartRef.current?.exportPng('crowdsense-today-vs-yesterday.png')
      }
      renderFullscreen={() => (
        <BaseChart
          option={option}
          theme={resolvedTheme}
          ariaLabel="Today vs yesterday occupancy chart (fullscreen)"
          className="h-[55vh]"
        />
      )}
      className={className}
    >
      <BaseChart
        ref={chartRef}
        option={option}
        theme={resolvedTheme}
        loading={loading}
        error={error}
        empty={!loading && !error && !hasData}
        emptyMessage="No occupancy comparison data available for today and yesterday."
        onRetry={onRetry}
        ariaLabel="Today versus yesterday hourly occupancy comparison chart"
        description="Line chart comparing today's hourly occupancy against yesterday's same-time-of-day occupancy."
      />
    </ChartContainer>
  );
}
