import { useMemo, useRef } from 'react';
import { BaseChart } from '@/components/charts/BaseChart';
import { ChartContainer } from '@/components/charts/ChartContainer';
import { buildCrowdLevelGaugeOption } from '@/components/charts/chart-utils';
import type {
  BaseChartHandle,
  TimeSeriesPoint,
} from '@/components/charts/chart-types';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useTheme } from '@/hooks/useTheme';

interface CrowdLevelGaugeChartProps {
  liveOccupancy: number | null;
  occupancyPoints: readonly TimeSeriesPoint[];
  loading?: boolean;
  error?: string | null;
  isLive?: boolean;
  lastUpdated?: number | null;
  onRetry?: () => void;
  className?: string;
}

export function CrowdLevelGaugeChart({
  liveOccupancy,
  occupancyPoints,
  loading = false,
  error = null,
  isLive = false,
  lastUpdated,
  onRetry,
  className,
}: CrowdLevelGaugeChartProps) {
  const { resolvedTheme } = useTheme();
  const reducedMotion = useReducedMotion();
  const chartRef = useRef<BaseChartHandle | null>(null);

  const { current, peak, sourceLabel, hasData } = useMemo(() => {
    const validPoints = occupancyPoints.filter(
      (p): p is { timestampUtc: number; value: number } =>
        typeof p.value === 'number' && Number.isFinite(p.value),
    );
    const maxHistorical = validPoints.reduce(
      (max, p) => Math.max(max, p.value),
      0,
    );
    const latestHistorical =
      validPoints.length > 0
        ? validPoints[validPoints.length - 1]!.value
        : null;

    const currentVal = liveOccupancy ?? latestHistorical;
    if (currentVal === null) {
      return {
        current: 0,
        peak: 0,
        sourceLabel: 'Awaiting occupancy data',
        hasData: false,
      };
    }

    const peakVal = Math.round(Math.max(maxHistorical, currentVal));
    const roundedCurrent = Math.round(currentVal);
    const ratio =
      peakVal > 0 ? Math.round((roundedCurrent / peakVal) * 100) : 0;
    const label =
      liveOccupancy !== null
        ? `Live stream • ${ratio}% of today's ${peakVal.toLocaleString()} peak`
        : `Latest hourly avg • ${ratio}% of today's ${peakVal.toLocaleString()} peak`;

    return {
      current: roundedCurrent,
      peak: peakVal,
      sourceLabel: label,
      hasData: true,
    };
  }, [liveOccupancy, occupancyPoints]);

  const option = useMemo(
    () =>
      buildCrowdLevelGaugeOption({
        current,
        peak,
        theme: resolvedTheme,
        reducedMotion,
      }),
    [current, peak, resolvedTheme, reducedMotion],
  );

  return (
    <ChartContainer
      title="How Crowded Right Now?"
      description={sourceLabel}
      isLive={isLive && liveOccupancy !== null}
      lastUpdated={lastUpdated}
      hasInteractiveData={hasData}
      onDownloadPng={() =>
        chartRef.current?.exportPng('crowdsense-current-crowd-level.png')
      }
      renderFullscreen={() => (
        <BaseChart
          option={option}
          theme={resolvedTheme}
          ariaLabel="Current crowd level gauge (fullscreen)"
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
        emptyMessage="No live or hourly occupancy data available yet."
        onRetry={onRetry}
        ariaLabel="Current venue crowd level gauge"
        description="Gauge comparing current venue occupancy against today's observed peak."
      />
    </ChartContainer>
  );
}
