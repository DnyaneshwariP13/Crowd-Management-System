import { format, formatDistanceToNow } from 'date-fns';
import { ArrowDownRight, ArrowUpRight, Bell } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { EmptyState } from '@/components/common/EmptyState';
import { ProfileAvatar } from '@/components/common/ProfileAvatar';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useSocketStore } from '@/features/realtime/socket.store';
import { cn } from '@/lib/utils';

function getSeverityTone(
  severity?: string,
): 'danger' | 'warning' | 'info' | 'neutral' {
  const s = severity?.toLowerCase();
  if (s === 'high' || s === 'critical') return 'danger';
  if (s === 'medium') return 'warning';
  if (s === 'low') return 'info';
  return 'neutral';
}

interface RecentActivityPanelProps {
  zoneFilter?: string | null;
}

export function RecentActivityPanel({
  zoneFilter,
}: RecentActivityPanelProps = {}) {
  const alerts = useSocketStore((state) => state.alerts);
  const isStale = useSocketStore((state) => state.isStale);

  const visibleAlerts = zoneFilter
    ? alerts.filter(
        (a) => (a.zoneName ?? a.zoneId ?? 'General Area') === zoneFilter,
      )
    : alerts;

  return (
    <Card className="shadow-surface-sm">
      <CardHeader className="flex flex-row items-start justify-between gap-2 p-5 pb-3 sm:p-6 sm:pb-3">
        <div className="space-y-1">
          <CardTitle className="text-base font-semibold tracking-tight sm:text-[17px]">
            Recent Movement Activity
          </CardTitle>
          <CardDescription className="text-xs sm:text-[13px]">
            {zoneFilter
              ? `Live entry and exit alerts for ${zoneFilter}.`
              : 'Live entry and exit alerts from Socket.IO (bounded to 50 events).'}
          </CardDescription>
        </div>
        {isStale && <StatusBadge label="Stale" tone="warning" />}
      </CardHeader>
      <CardContent className="p-5 pt-2 sm:p-6 sm:pt-2">
        {visibleAlerts.length === 0 ? (
          <EmptyState
            title="No movement alerts yet"
            description="Real-time entry and exit alerts will appear here when emitted by the backend stream."
            icon={<Bell className="h-5 w-5" />}
          />
        ) : (
          <ul
            className="divide-y rounded-xl border"
            aria-label="Recent movement alerts"
          >
            {visibleAlerts.slice(0, 10).map((alert, idx) => {
              const isEntry = alert.action.toLowerCase() === 'entry';
              const isLatest = idx === 0;
              return (
                <li
                  key={
                    alert.eventId ??
                    `${alert.action}-${alert.timestampUtc}-${idx}`
                  }
                  className={cn(
                    'flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm transition-colors duration-150',
                    isLatest && 'bg-primary/[0.03]',
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                        isEntry
                          ? 'bg-success/10 text-success'
                          : 'bg-muted text-muted-foreground',
                      )}
                      aria-hidden="true"
                    >
                      {isEntry ? (
                        <ArrowDownRight className="h-4 w-4" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" />
                      )}
                    </span>
                    {alert.personName && (
                      <ProfileAvatar
                        seed={alert.personName}
                        name={alert.personName}
                        size="sm"
                      />
                    )}
                    <div>
                      <span className="font-medium capitalize text-foreground">
                        {alert.action}
                      </span>
                      {(alert.zoneName || alert.zoneId) && (
                        <span className="text-muted-foreground">
                          {' '}
                          • {alert.zoneName ?? alert.zoneId}
                        </span>
                      )}
                      {alert.siteId && (
                        <span className="text-xs text-muted-foreground">
                          {' '}
                          ({alert.siteId})
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    {alert.severity && (
                      <StatusBadge
                        label={alert.severity}
                        tone={getSeverityTone(alert.severity)}
                      />
                    )}
                    <span
                      className="text-xs text-muted-foreground tabular-nums"
                      title={format(alert.timestampUtc, 'HH:mm:ss')}
                    >
                      {formatDistanceToNow(alert.timestampUtc, {
                        addSuffix: true,
                      })}{' '}
                      ({format(alert.timestampUtc, 'HH:mm:ss')})
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
