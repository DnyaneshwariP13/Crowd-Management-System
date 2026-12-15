import { useMemo, useRef } from 'react';
import { BaseChart } from '@/components/charts/BaseChart';
import { ChartContainer } from '@/components/charts/ChartContainer';
import { buildMovementFlowOption } from '@/components/charts/chart-utils';
import type {
  BaseChartHandle,
  MovementFlowItem,
} from '@/components/charts/chart-types';
import { useSocketStore } from '@/features/realtime/socket.store';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useTheme } from '@/hooks/useTheme';

interface MovementFlowChartProps {
  siteId: string | null;
  className?: string;
}

export function MovementFlowChart({
  siteId,
  className,
}: MovementFlowChartProps) {
  const { resolvedTheme } = useTheme();
  const reducedMotion = useReducedMotion();
  const chartRef = useRef<BaseChartHandle | null>(null);

  const alerts = useSocketStore((s) => s.alerts);
  const status = useSocketStore((s) => s.status);
  const isStale = useSocketStore((s) => s.isStale);

  const items = useMemo<MovementFlowItem[]>(() => {
    const byZone = new Map<string, MovementFlowItem>();

    for (const event of alerts) {
      if (siteId && event.siteId && event.siteId !== siteId) continue;
      const zoneName = event.zoneName ?? event.zoneId ?? 'General Area';
      const existing = byZone.get(zoneName) ?? {
        zoneName,
        entries: 0,
        exits: 0,
      };
      if (event.action === 'entry') {
        existing.entries += 1;
      } else if (event.action === 'exit') {
        existing.exits += 1;
      }
      byZone.set(zoneName, existing);
    }

    return Array.from(byZone.values()).sort(
      (a, b) => b.entries + b.exits - (a.entries + a.exits),
    );
  }, [alerts, siteId]);

  const hasData = items.length > 0;

  const option = useMemo(
    () =>
      buildMovementFlowOption({
        items,
        theme: resolvedTheme,
        reducedMotion,
      }),
    [items, resolvedTheme, reducedMotion],
  );

  return (
    <ChartContainer
      title="Entry vs. Exit Flow by Zone"
      description="Live movement event counts per zone from the Socket.IO alert stream."
      isLive={status === 'live' && hasData && !isStale}
      hasInteractiveData={hasData}
      onDownloadPng={() =>
        chartRef.current?.exportPng('crowdsense-movement-flow.png')
      }
      renderFullscreen={() => (
        <BaseChart
          option={option}
          theme={resolvedTheme}
          ariaLabel="Entry vs exit flow chart (fullscreen)"
          className="h-[55vh]"
        />
      )}
      className={className}
    >
      <BaseChart
        ref={chartRef}
        option={option}
        theme={resolvedTheme}
        empty={!hasData}
        emptyMessage="Waiting for live entry/exit alert events."
        ariaLabel="Entry versus exit movement flow bar chart"
        description="Grouped bar chart comparing live entry and exit counts by zone."
      />
    </ChartContainer>
  );
}
