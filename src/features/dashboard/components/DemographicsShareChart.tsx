import { useMemo, useRef } from 'react';
import { BaseChart } from '@/components/charts/BaseChart';
import { ChartContainer } from '@/components/charts/ChartContainer';
import { buildDemographicsShareOption } from '@/components/charts/chart-utils';
import type {
  BaseChartHandle,
  DemographicTrendPoint,
} from '@/components/charts/chart-types';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useTheme } from '@/hooks/useTheme';

interface DemographicsShareChartProps {
  points: readonly DemographicTrendPoint[];
  categories: readonly string[];
  timezone?: string;
  loading?: boolean;
  error?: string | null;
  lastUpdated?: number | null;
  onRetry?: () => void;
  className?: string;
}

export function DemographicsShareChart({
  points,
  categories,
  timezone = 'UTC',
  loading = false,
  error = null,
  lastUpdated,
  onRetry,
  className,
}: DemographicsShareChartProps) {
  const { resolvedTheme } = useTheme();
  const reducedMotion = useReducedMotion();
  const chartRef = useRef<BaseChartHandle | null>(null);

  const hasData = points.length > 0 && categories.length > 0;

  const option = useMemo(
    () =>
      buildDemographicsShareOption({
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
      title="Demographics Share Over Time"
      description="Normalized 100% stacked share across hourly demographic buckets."
      lastUpdated={lastUpdated}
      hasInteractiveData={hasData}
      onResetZoom={
        points.length > 2 ? () => chartRef.current?.resetZoom() : undefined
      }
      onDownloadPng={() =>
        chartRef.current?.exportPng('crowdsense-demographics-share.png')
      }
      renderFullscreen={() => (
        <BaseChart
          option={option}
          theme={resolvedTheme}
          ariaLabel="Demographics percentage share chart (fullscreen)"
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
        emptyMessage="No demographic share data available for the selected range."
        onRetry={onRetry}
        ariaLabel="Demographics share stacked area chart"
        description="100% stacked area chart showing how demographic proportions shift over time."
      />
    </ChartContainer>
  );
}
