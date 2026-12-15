import { useMemo, useRef } from 'react';
import { BaseChart } from '@/components/charts/BaseChart';
import { ChartContainer } from '@/components/charts/ChartContainer';
import { buildDwellDistributionOption } from '@/components/charts/chart-utils';
import type {
  BaseChartHandle,
  DwellBucketItem,
} from '@/components/charts/chart-types';
import type { CrowdEntryRowViewModel } from '@/features/crowd-entries/adapters/entryExitAdapter';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useTheme } from '@/hooks/useTheme';

interface DwellDistributionChartProps {
  records: readonly CrowdEntryRowViewModel[];
  loading?: boolean;
  error?: string | null;
  lastUpdated?: number | null;
  onRetry?: () => void;
  className?: string;
}

export function DwellDistributionChart({
  records,
  loading = false,
  error = null,
  lastUpdated,
  onRetry,
  className,
}: DwellDistributionChartProps) {
  const { resolvedTheme } = useTheme();
  const reducedMotion = useReducedMotion();
  const chartRef = useRef<BaseChartHandle | null>(null);

  const buckets = useMemo<DwellBucketItem[]>(() => {
    let under15 = 0;
    let from15To30 = 0;
    let from30To60 = 0;
    let over60 = 0;
    let stillInside = 0;

    for (const record of records) {
      if (record.isInside || record.dwellMinutes === null) {
        stillInside += 1;
      } else if (record.dwellMinutes < 15) {
        under15 += 1;
      } else if (record.dwellMinutes < 30) {
        from15To30 += 1;
      } else if (record.dwellMinutes < 60) {
        from30To60 += 1;
      } else {
        over60 += 1;
      }
    }

    return [
      { label: '< 15m', count: under15 },
      { label: '15–30m', count: from15To30 },
      { label: '30–60m', count: from30To60 },
      { label: '60m+', count: over60 },
      { label: 'Still Inside', count: stillInside, isInsideBucket: true },
    ];
  }, [records]);

  const hasData = records.length > 0;

  const option = useMemo(
    () =>
      buildDwellDistributionOption({
        buckets,
        theme: resolvedTheme,
        reducedMotion,
      }),
    [buckets, resolvedTheme, reducedMotion],
  );

  return (
    <ChartContainer
      title="Dwell Time Distribution"
      description="Visit duration buckets from recent entry–exit records."
      lastUpdated={lastUpdated}
      hasInteractiveData={hasData}
      onDownloadPng={() =>
        chartRef.current?.exportPng('crowdsense-dwell-distribution.png')
      }
      renderFullscreen={() => (
        <BaseChart
          option={option}
          theme={resolvedTheme}
          ariaLabel="Dwell time distribution chart (fullscreen)"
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
        emptyMessage="No entry–exit records available to compute dwell distribution."
        onRetry={onRetry}
        ariaLabel="Dwell time distribution bar chart"
        description="Bar chart grouping visitor sessions into dwell duration ranges and active inside visits."
      />
    </ChartContainer>
  );
}
