import { useMemo, useRef } from 'react';
import { BaseChart } from '@/components/charts/BaseChart';
import { ChartContainer } from '@/components/charts/ChartContainer';
import { buildOccupancyChartOption } from '@/components/charts/chart-utils';
import type {
  BaseChartHandle,
  TimeSeriesPoint,
} from '@/components/charts/chart-types';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useTheme } from '@/hooks/useTheme';

interface OccupancyChartProps {
  points: readonly TimeSeriesPoint[];
  timezone?: string;
  loading?: boolean;
  error?: string | null;
  isLive?: boolean;
  lastUpdated?: number | null;
  onRetry?: () => void;
  className?: string;
}

export function OccupancyChart({
  points,
  timezone = 'UTC',
  loading = false,
  error = null,
  isLive = false,
  lastUpdated,
  onRetry,
  className,
}: OccupancyChartProps) {
  const { resolvedTheme } = useTheme();
  const reducedMotion = useReducedMotion();
  const chartRef = useRef<BaseChartHandle | null>(null);

  const hasData = points.some((p) => p.value !== null);

  const option = useMemo(
    () =>
      buildOccupancyChartOption({
        points,
        timezone,
        theme: resolvedTheme,
        isLive,
        reducedMotion,
      }),
    [points, timezone, resolvedTheme, isLive, reducedMotion],
  );

  return (
    <ChartContainer
      title="Occupancy Timeline"
      description="Hourly occupancy trend with peak and live indicators."
      isLive={isLive && hasData}
      lastUpdated={lastUpdated}
      hasInteractiveData={hasData}
      onResetZoom={
        points.length > 2 ? () => chartRef.current?.resetZoom() : undefined
      }
      onDownloadPng={() =>
        chartRef.current?.exportPng('crowdsense-occupancy-timeline.png')
      }
      renderFullscreen={() => (
        <BaseChart
          option={option}
          theme={resolvedTheme}
          ariaLabel="Occupancy timeline chart (fullscreen)"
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
        emptyMessage="No occupancy timeline data available for the selected range."
        onRetry={onRetry}
        ariaLabel="Occupancy timeline chart"
        description={`Interactive area chart showing occupancy across ${points.length} time buckets.`}
      />
    </ChartContainer>
  );
}
