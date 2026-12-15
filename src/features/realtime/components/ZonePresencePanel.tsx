import { formatDistanceToNow } from 'date-fns';
import { AlertTriangle, Layers } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { EmptyState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useSocketStore } from '@/features/realtime/socket.store';
import type { SiteZone } from '@/features/sites/schemas/siteSchema';
import { cn } from '@/lib/utils';

interface ZonePresencePanelProps {
  siteId: string | null;
  zones?: readonly SiteZone[];
}

export function ZonePresencePanel({
  siteId,
  zones = [],
}: ZonePresencePanelProps) {
  const liveOccupancyByZone = useSocketStore(
    (state) => state.liveOccupancyByZone,
  );
  const attentionZones = useSocketStore((state) => state.attentionZones);
  const isStale = useSocketStore((state) => state.isStale);

  const zoneSnapshots = Object.values(liveOccupancyByZone).filter(
    (z) => !siteId || z.siteId === siteId,
  );

  const siteAttention = Object.values(attentionZones).filter(
    (a) => !siteId || !a.siteId || a.siteId === siteId,
  );

  const zoneMap = new Map(zones.map((z) => [z.zoneId, z]));

  return (
    <Card className="shadow-surface-sm">
      <CardHeader className="flex flex-row items-start justify-between gap-2 p-5 pb-3 sm:p-6 sm:pb-3">
        <div className="space-y-1">
          <CardTitle className="text-base font-semibold tracking-tight sm:text-[17px]">
            Zone &amp; Floor Live Presence
          </CardTitle>
          <CardDescription className="text-xs sm:text-[13px]">
            Real-time occupancy per zone/floor and areas flagged by alerts.
          </CardDescription>
        </div>
        {isStale && <StatusBadge label="Stale" tone="warning" />}
      </CardHeader>
      <CardContent className="space-y-4 p-5 pt-2 sm:p-6 sm:pt-2">
        {siteAttention.length > 0 && (
          <div
            role="status"
            aria-label="Areas requiring operator attention"
            className="space-y-2 rounded-xl border border-warning/40 bg-warning/10 p-3.5"
          >
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-warning-foreground dark:text-warning">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Operator Attention Highlighted</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {siteAttention.map((item) => (
                <StatusBadge
                  key={item.zoneKey}
                  label={`${item.zoneName ?? item.zoneId} • ${item.action} (${item.severity})`}
                  tone="danger"
                />
              ))}
            </div>
          </div>
        )}

        {zoneSnapshots.length === 0 ? (
          <EmptyState
            title="No zone-level occupancy events yet"
            description="Zone and floor counts will appear here when emitted by the live_occupancy stream."
            icon={<Layers className="h-5 w-5" />}
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {zoneSnapshots.map((snap) => {
              const meta = zoneMap.get(snap.zoneId);
              const label =
                snap.zoneName ??
                meta?.name ??
                (snap.floor ? `Floor ${snap.floor}` : snap.zoneId);
              const hasAttention = siteAttention.some(
                (a) => a.zoneId === snap.zoneId || a.zoneName === label,
              );

              return (
                <div
                  key={`${snap.siteId}:${snap.zoneId}`}
                  className={cn(
                    'flex items-center justify-between rounded-xl border bg-card p-3.5 transition-colors',
                    hasAttention
                      ? 'border-destructive/50 bg-destructive/[0.03]'
                      : 'border-border',
                  )}
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate text-sm font-medium text-foreground">
                      {label}
                    </p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {formatDistanceToNow(snap.timestampUtc, {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-semibold text-foreground tabular-nums">
                      {snap.occupancy.toLocaleString()}
                    </p>
                    <p className="text-[11px] text-muted-foreground">people</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
