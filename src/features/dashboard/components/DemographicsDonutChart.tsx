import { useMemo, useRef, useState } from 'react';
import { BaseChart } from '@/components/charts/BaseChart';
import { ChartContainer } from '@/components/charts/ChartContainer';
import { buildDemographicsDonutOption } from '@/components/charts/chart-utils';
import type {
  BaseChartHandle,
  DemographicSlice,
} from '@/components/charts/chart-types';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useTheme } from '@/hooks/useTheme';

interface DemographicsDonutChartProps {
  slices: readonly DemographicSlice[];
  total: number | null;
  loading?: boolean;
  error?: string | null;
  lastUpdated?: number | null;
  onRetry?: () => void;
  className?: string;
}

export function DemographicsDonutChart({
  slices,
  total,
  loading = false,
  error = null,
  lastUpdated,
  onRetry,
  className,
}: DemographicsDonutChartProps) {
  const { resolvedTheme } = useTheme();
  const reducedMotion = useReducedMotion();
  const chartRef = useRef<BaseChartHandle | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<
    Record<string, boolean> | undefined
  >(undefined);

  const hasData = slices.length > 0 && (total ?? 0) > 0;

  const option = useMemo(
    () =>
      buildDemographicsDonutOption({
        slices,
        total,
        theme: resolvedTheme,
        selectedCategories,
        reducedMotion,
      }),
    [slices, total, resolvedTheme, selectedCategories, reducedMotion],
  );

  return (
    <ChartContainer
      title="Demographics Distribution"
      description="Visitor breakdown by demographic category."
      lastUpdated={lastUpdated}
      hasInteractiveData={hasData}
      onDownloadPng={() =>
        chartRef.current?.exportPng('crowdsense-demographics-distribution.png')
      }
      renderFullscreen={() => (
        <BaseChart
          option={option}
          theme={resolvedTheme}
          onLegendSelectChange={setSelectedCategories}
          ariaLabel="Demographics distribution donut chart (fullscreen)"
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
        emptyMessage="No demographic distribution data available for the selected range."
        onRetry={onRetry}
        onLegendSelectChange={setSelectedCategories}
        ariaLabel="Demographics distribution donut chart"
        description="Donut chart displaying demographic counts, percentages, and interactive category filtering."
      />
    </ChartContainer>
  );
}
