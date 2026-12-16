import { useMemo, useRef } from 'react';
import { BaseChart } from '@/components/charts/BaseChart';
import { ChartContainer } from '@/components/charts/ChartContainer';
import { buildZoneOccupancyOption } from '@/components/charts/chart-utils';
import type {
  BaseChartHandle,
  ZoneOccupancyItem,
} from '@/components/charts/chart-types';
import type { CrowdEntryRowViewModel } from '@/features/crowd-entries/adapters/entryExitAdapter';
import { useSocketStore } from '@/features/realtime/socket.store';
import type { SiteZone } from '@/features/sites/schemas/siteSchema';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useTheme } from '@/hooks/useTheme';

interface ZoneOccupancyChartProps {
  siteId: string | null;
  zones?: readonly SiteZone[];
  records?: readonly CrowdEntryRowViewModel[];
  loading?: boolean;
  lastUpdated?: number | null;
  onZoneSelect?: (zoneName: string) => void;
  className?: string;
}

export function ZoneOccupancyChart({
  siteId,
  zones = [],
  records = [],
  loading = false,
  lastUpdated,
  onZoneSelect,
  className,
}: ZoneOccupancyChartProps) {
  const { resolvedTheme } = useTheme();
  const reducedMotion = useReducedMotion();
  const chartRef = useRef<BaseChartHandle | null>(null);

  const liveOccupancyByZone = useSocketStore((s) => s.liveOccupancyByZone);
  const attentionZones = useSocketStore((s) => s.attentionZones);
  const isStale = useSocketStore((s) => s.isStale);
  const status = useSocketStore((s) => s.status);

  const { items, hasLiveZoneStream } = useMemo(() => {
    const zoneMetaMap = new Map(zones.map((z) => [z.zoneId, z]));
    const zoneNameMap = new Map(zones.map((z) => [z.name, z]));
    const attentionSet = new Set(
      Object.values(attentionZones)
        .filter((a) => !siteId || !a.siteId || a.siteId === siteId)
        .map((a) => a.zoneId ?? a.zoneName ?? a.zoneKey),
    );

    const liveItems: ZoneOccupancyItem[] = Object.values(liveOccupancyByZone)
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
          occupancy: Math.round(snap.occupancy),
          hasAlert: attentionSet.has(snap.zoneId) || attentionSet.has(zoneName),
          securityLevel: meta?.securityLevel,
        };
      });

    if (liveItems.length > 0) {
      return { items: liveItems, hasLiveZoneStream: true };
    }

    // Seed from active inside visitors in entry-exit records when live zone stream has not emitted yet
    const byZone = new Map<string, ZoneOccupancyItem>();
    for (const record of records) {
      if (!record.isInside) continue;
      const zoneName = record.zoneName || 'Unknown Zone';
      const meta = zoneMetaMap.get(record.zoneId) ?? zoneNameMap.get(zoneName);
      const existing = byZone.get(zoneName) ?? {
        zoneId: record.zoneId || zoneName,
        zoneName,
        occupancy: 0,
        hasAlert: attentionSet.has(record.zoneId) || attentionSet.has(zoneName),
        securityLevel: meta?.securityLevel,
      };
      existing.occupancy += 1;
      byZone.set(zoneName, existing);
    }

    return {
      items: Array.from(byZone.values()),
      hasLiveZoneStream: false,
    };
  }, [liveOccupancyByZone, attentionZones, zones, records, siteId]);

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
      description={
        hasLiveZoneStream
          ? 'Live occupancy across zones and floors (amber bars indicate active alerts).'
          : 'Active inside visitors per zone from recent entry–exit records (updates live on zone stream).'
      }
      isLive={status === 'live' && hasLiveZoneStream && !isStale}
      lastUpdated={lastUpdated}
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
        loading={loading && !hasLiveZoneStream}
        empty={!loading && !hasData}
        emptyMessage="No active zone occupancy or inside-visitor records available."
        onDataClick={onZoneSelect}
        ariaLabel="Zone occupancy breakdown bar chart"
        description="Horizontal bar chart comparing occupancy across venue zones and floors."
      />
    </ChartContainer>
  );
}
