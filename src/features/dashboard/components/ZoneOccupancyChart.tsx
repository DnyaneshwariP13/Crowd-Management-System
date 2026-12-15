import { useMemo, useRef } from 'react';
import { BaseChart } from '@/components/charts/BaseChart';
import { ChartContainer } from '@/components/charts/ChartContainer';
import { buildZoneOccupancyOption } from '@/components/charts/chart-utils';
import type {
  BaseChartHandle,
  ZoneOccupancyItem,
} from '@/components/charts/chart-types';
import { useSocketStore } from '@/features/realtime/socket.store';
import type { SiteZone } from '@/features/sites/schemas/siteSchema';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useTheme } from '@/hooks/useTheme';

interface ZoneOccupancyChartProps {
  siteId: string | null;
  zones?: readonly SiteZone[];
  className?: string;
}

export function ZoneOccupancyChart({
  siteId,
  zones = [],
  className,
}: ZoneOccupancyChartProps) {
  const { resolvedTheme } = useTheme();
  const reducedMotion = useReducedMotion();
  const chartRef = useRef<BaseChartHandle | null>(null);

  const liveOccupancyByZone = useSocketStore((s) => s.liveOccupancyByZone);
  const attentionZones = useSocketStore((s) => s.attentionZones);
  const isStale = useSocketStore((s) => s.isStale);
  const status = useSocketStore((s) => s.status);

  const items = useMemo<ZoneOccupancyItem[]>(() => {
    const zoneMetaMap = new Map(zones.map((z) => [z.zoneId, z]));
    const attentionSet = new Set(
      Object.values(attentionZones)
        .filter((a) => !siteId || !a.siteId || a.siteId === siteId)
        .map((a) => a.zoneId ?? a.zoneName ?? a.zoneKey),
    );

    return Object.values(liveOccupancyByZone)
      .filter((snap) => !siteId || snap.siteId === siteId)
      .map((snap) => {
        const meta = zoneMetaMap.get(snap.zoneId);
        const zoneName =
          snap.zoneName ??
          meta?.name ??
          (snap.floor ? `Floor ${snap.floor}` : snap.zoneId);
        return {
          zoneId: snap.zoneId,
          zoneName,
          occupancy: snap.occupancy,
          hasAlert: attentionSet.has(snap.zoneId) || attentionSet.has(zoneName),
          securityLevel: meta?.securityLevel,
        };
      });
  }, [liveOccupancyByZone, attentionZones, zones, siteId]);

  const hasData = items.length > 0;

  const option = useMemo(
    () =>
      buildZoneOccupancyOption({
        zones: items,
        theme: resolvedTheme,
        reducedMotion,
      }),
    [items, resolvedTheme, reducedMotion],
  );

  return (
    <ChartContainer
      title="Zone Occupancy Breakdown"
      description="Live occupancy across zones and floors (amber bars indicate active alerts)."
      isLive={status === 'live' && hasData && !isStale}
      hasInteractiveData={hasData}
      onDownloadPng={() =>
        chartRef.current?.exportPng('crowdsense-zone-occupancy.png')
      }
      renderFullscreen={() => (
        <BaseChart
          option={option}
          theme={resolvedTheme}
          ariaLabel="Zone occupancy breakdown chart (fullscreen)"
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
        emptyMessage="Waiting for zone-level live_occupancy stream events."
        ariaLabel="Zone occupancy breakdown bar chart"
        description="Horizontal bar chart comparing real-time occupancy across venue zones and floors."
      />
    </ChartContainer>
  );
}
