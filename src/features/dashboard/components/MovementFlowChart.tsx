import { useMemo, useRef } from 'react';
import { BaseChart } from '@/components/charts/BaseChart';
import { ChartContainer } from '@/components/charts/ChartContainer';
import { buildMovementFlowOption } from '@/components/charts/chart-utils';
import type {
  BaseChartHandle,
  MovementFlowItem,
} from '@/components/charts/chart-types';
import type { CrowdEntryRowViewModel } from '@/features/crowd-entries/adapters/entryExitAdapter';
import { useSocketStore } from '@/features/realtime/socket.store';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useTheme } from '@/hooks/useTheme';

interface MovementFlowChartProps {
  siteId: string | null;
  records?: readonly CrowdEntryRowViewModel[];
  loading?: boolean;
  lastUpdated?: number | null;
  onZoneSelect?: (zoneName: string) => void;
  className?: string;
}

export function MovementFlowChart({
  siteId,
  records = [],
  loading = false,
  lastUpdated,
  onZoneSelect,
  className,
}: MovementFlowChartProps) {
  const { resolvedTheme } = useTheme();
  const reducedMotion = useReducedMotion();
  const chartRef = useRef<BaseChartHandle | null>(null);

  const alerts = useSocketStore((s) => s.alerts);
  const status = useSocketStore((s) => s.status);
  const isStale = useSocketStore((s) => s.isStale);

  const { items, hasLiveAlerts } = useMemo(() => {
    const byZone = new Map<string, MovementFlowItem>();

    // Seed from historical entry-exit records
    for (const record of records) {
      const zoneName = record.zoneName || 'General Area';
      const existing = byZone.get(zoneName) ?? {
        zoneName,
        entries: 0,
        exits: 0,
      };
      existing.entries += 1;
      if (!record.isInside) {
        existing.exits += 1;
      }
      byZone.set(zoneName, existing);
    }

    // Layer live Socket.IO alert events on top
    let liveCount = 0;
    for (const event of alerts) {
      if (siteId && event.siteId && event.siteId !== siteId) continue;
      liveCount += 1;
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

    return {
      items: Array.from(byZone.values()).sort(
        (a, b) => b.entries + b.exits - (a.entries + a.exits),
      ),
      hasLiveAlerts: liveCount > 0,
    };
  }, [records, alerts, siteId]);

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
      description={
        hasLiveAlerts
          ? 'Zone entries and exits from entry–exit records + live Socket.IO alerts.'
          : 'Zone entries and exits from recent entry–exit records (updates live with alerts).'
      }
      isLive={status === 'live' && hasLiveAlerts && !isStale}
      lastUpdated={lastUpdated}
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
        loading={loading && !hasLiveAlerts}
        empty={!loading && !hasData}
        emptyMessage="No entry/exit records or live movement alerts available yet."
        onDataClick={onZoneSelect}
        ariaLabel="Entry versus exit movement flow bar chart"
        description="Grouped bar chart comparing entry and exit counts by zone."
      />
    </ChartContainer>
  );
}
