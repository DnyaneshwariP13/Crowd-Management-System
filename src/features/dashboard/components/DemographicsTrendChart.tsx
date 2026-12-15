import { useMemo, useRef } from 'react';
import { BaseChart } from '@/components/charts/BaseChart';
import { ChartContainer } from '@/components/charts/ChartContainer';
import { buildDemographicsTrendOption } from '@/components/charts/chart-utils';
import type {
  BaseChartHandle,
  DemographicTrendPoint,
} from '@/components/charts/chart-types';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useTheme } from '@/hooks/useTheme';

interface DemographicsTrendChartProps {
  points: readonly DemographicTrendPoint[];
  categories: readonly string[];
  timezone?: string;
  loading?: boolean;
  error?: string | null;
  lastUpdated?: number | null;
  onRetry?: () => void;
  className?: string;
}

export function DemographicsTrendChart({
  points,
  categories,
  timezone = 'UTC',
  loading = false,
  error = null,
  lastUpdated,
  onRetry,
  className,
}: DemographicsTrendChartProps) {
  const { resolvedTheme } = useTheme();
  const reducedMotion = useReducedMotion();
  const chartRef = useRef<BaseChartHandle | null>(null);

  const hasData = points.length > 0 && categories.length > 0;

  const option = useMemo(
    () =>
      buildDemographicsTrendOption({
        points,
        categories,
        timezone,
        theme: resolvedTheme,
        reducedMotion,
      }),
    [points, categories, timezone, resolvedTheme, reducedMotion],
  );

  return (
    <ChartContainer
      title="Demographics Trend"
      description="Multi-series visitor counts over time across hourly buckets."
      lastUpdated={lastUpdated}
      hasInteractiveData={hasData}
      onResetZoom={
        points.length > 2 ? () => chartRef.current?.resetZoom() : undefined
      }
      onDownloadPng={() =>
        chartRef.current?.exportPng('crowdsense-demographics-trend.png')
      }
      renderFullscreen={() => (
        <BaseChart
          option={option}
          theme={resolvedTheme}
          ariaLabel="Demographics time-series chart (fullscreen)"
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
        emptyMessage="No demographic time-series data available for the selected range."
        onRetry={onRetry}
        ariaLabel="Demographics time-series chart"
        description={`Multi-series line chart tracking ${categories.join(', ') || 'demographic categories'} over time.`}
      />
    </ChartContainer>
  );
}
