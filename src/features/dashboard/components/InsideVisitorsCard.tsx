import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Users } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LastUpdated } from '@/components/common/LastUpdated';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { ProfileAvatar } from '@/components/common/ProfileAvatar';
import { StatusBadge } from '@/components/common/StatusBadge';
import type { CrowdEntryRowViewModel } from '@/features/crowd-entries/adapters/entryExitAdapter';
import { cn } from '@/lib/utils';

interface InsideVisitorsCardProps {
  records: readonly CrowdEntryRowViewModel[];
  loading?: boolean;
  error?: string | null;
  lastUpdated?: number | null;
  onRetry?: () => void;
  zoneFilter?: string | null;
  className?: string;
}

export function InsideVisitorsCard({
  records,
  loading = false,
  error = null,
  lastUpdated,
  onRetry,
  zoneFilter,
  className,
}: InsideVisitorsCardProps) {
  const insideVisitors = useMemo(
    () =>
      records.filter(
        (r) => r.isInside && (!zoneFilter || r.zoneName === zoneFilter),
      ),
    [records, zoneFilter],
  );

  return (
    <Card className={cn('shadow-surface-sm', className)}>
      <CardHeader className="flex flex-row items-start justify-between gap-2 p-5 pb-3 sm:p-6 sm:pb-3">
        <div className="space-y-1">
          <CardTitle className="text-base font-semibold tracking-tight sm:text-[17px]">
            Visitors Still Inside
          </CardTitle>
          <CardDescription className="text-xs sm:text-[13px]">
            {insideVisitors.length} active{' '}
            {insideVisitors.length === 1 ? 'visitor' : 'visitors'} without an
            exit timestamp{zoneFilter ? ` in ${zoneFilter}` : ''}.
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          {lastUpdated && <LastUpdated timestamp={lastUpdated} />}
          <Link
            to="/crowd-entries?status=inside"
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>View all</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </CardHeader>
      <CardContent className="p-5 pt-2 sm:p-6 sm:pt-2">
        {loading ? (
          <div className="space-y-2.5">
            <LoadingSkeleton className="h-12 w-full" />
            <LoadingSkeleton className="h-12 w-full" />
            <LoadingSkeleton className="h-12 w-full" />
          </div>
        ) : error ? (
          <ErrorState
            title="Unable to load active visitors"
            message={error}
            onRetry={onRetry}
          />
        ) : insideVisitors.length === 0 ? (
          <EmptyState
            title="No visitors currently inside"
            description="Recent entry–exit records all have exit timestamps."
            icon={<Users className="h-5 w-5" />}
          />
        ) : (
          <div className="max-h-[300px] space-y-2 overflow-y-auto pr-1">
            {insideVisitors.slice(0, 10).map((visitor) => (
              <div
                key={`${visitor.personId}-${visitor.entryUtc}`}
                className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/20 px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <ProfileAvatar
                    name={visitor.personName}
                    seed={visitor.personId || visitor.personName}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {visitor.personName}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {visitor.zoneName} • Entered {visitor.entryLocal}
                    </p>
                  </div>
                </div>
                <StatusBadge label="Inside" tone="success" />
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
