import { useEffect, useMemo } from 'react';
import { Activity, Clock, MapPin, RefreshCw, Users } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { MetricCard } from '@/components/common/MetricCard';
import { ErrorState } from '@/components/common/ErrorState';
import { LastUpdated } from '@/components/common/LastUpdated';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  adaptDemographicsData,
  adaptOccupancySeries,
} from '@/features/dashboard/adapters/analyticsAdapter';
import { DemographicsDonutChart } from '@/features/dashboard/components/DemographicsDonutChart';
import { DemographicsShareChart } from '@/features/dashboard/components/DemographicsShareChart';
import { DemographicsTrendChart } from '@/features/dashboard/components/DemographicsTrendChart';
import { DwellDistributionChart } from '@/features/dashboard/components/DwellDistributionChart';
import { MovementFlowChart } from '@/features/dashboard/components/MovementFlowChart';
import { OccupancyChart } from '@/features/dashboard/components/OccupancyChart';
import { ZoneOccupancyChart } from '@/features/dashboard/components/ZoneOccupancyChart';
import { useCrowdEntries } from '@/features/crowd-entries/hooks/useCrowdEntries';
import { useDemographics } from '@/features/dashboard/hooks/useDemographics';
import { useDwellTime } from '@/features/dashboard/hooks/useDwellTime';
import { useFootfall } from '@/features/dashboard/hooks/useFootfall';
import { useOccupancy } from '@/features/dashboard/hooks/useOccupancy';
import { RecentActivityPanel } from '@/features/realtime/components/RecentActivityPanel';
import { ZonePresencePanel } from '@/features/realtime/components/ZonePresencePanel';
import { useSocketStore } from '@/features/realtime/socket.store';
import { useSites } from '@/features/sites/hooks/useSites';
import { normalizeApiError } from '@/lib/apiError';
import { useDashboardStore } from '@/stores/useDashboardStore';

export function DashboardPage() {
  const selectedSiteId = useDashboardStore((s) => s.selectedSiteId);
  const dateRange = useDashboardStore((s) => s.dateRange);
  const setSelectedSiteId = useDashboardStore((s) => s.setSelectedSiteId);
  const refreshDateRange = useDashboardStore((s) => s.refreshDateRange);

  const sitesQuery = useSites();

  useEffect(() => {
    if (!selectedSiteId && sitesQuery.data && sitesQuery.data.length > 0) {
      setSelectedSiteId(sitesQuery.data[0]!.siteId);
    }
  }, [selectedSiteId, sitesQuery.data, setSelectedSiteId]);

  const activeSite = useMemo(
    () => sitesQuery.data?.find((s) => s.siteId === selectedSiteId) ?? null,
    [sitesQuery.data, selectedSiteId],
  );

  const queryParams = useMemo(
    () =>
      selectedSiteId
        ? {
            siteId: selectedSiteId,
            fromUtc: dateRange.fromUtc,
            toUtc: dateRange.toUtc,
          }
        : null,
    [selectedSiteId, dateRange.fromUtc, dateRange.toUtc],
  );

  const liveOccupancySnapshot = useSocketStore((s) =>
    selectedSiteId ? s.liveOccupancyBySite[selectedSiteId] : undefined,
  );
  const realtimeStatus = useSocketStore((s) => s.status);
  const isRealtimeStale = useSocketStore((s) => s.isStale);

  const entryExitParams = useMemo(
    () =>
      queryParams
        ? {
            ...queryParams,
            pageNumber: 1,
            pageSize: 50,
          }
        : null,
    [queryParams],
  );

  // Parallel independent analytics queries
  const footfallQuery = useFootfall(queryParams);
  const dwellQuery = useDwellTime(queryParams);
  const occupancyQuery = useOccupancy(queryParams);
  const demographicsQuery = useDemographics(queryParams);
  const entryExitQuery = useCrowdEntries(entryExitParams);

  const occupancyVm = useMemo(
    () => adaptOccupancySeries(occupancyQuery.data?.raw),
    [occupancyQuery.data],
  );

  const demographicsVm = useMemo(
    () => adaptDemographicsData(demographicsQuery.data?.raw),
    [demographicsQuery.data],
  );

  const latestSync = Math.max(
    footfallQuery.dataUpdatedAt || 0,
    dwellQuery.dataUpdatedAt || 0,
    occupancyQuery.dataUpdatedAt || 0,
    demographicsQuery.dataUpdatedAt || 0,
    entryExitQuery.dataUpdatedAt || 0,
  );

  const handleRefreshAll = () => {
    refreshDateRange();
    void sitesQuery.refetch();
    void footfallQuery.refetch();
    void dwellQuery.refetch();
    void occupancyQuery.refetch();
    void demographicsQuery.refetch();
    void entryExitQuery.refetch();
  };

  return (
    <section className="space-y-6" aria-label="Overview dashboard">
      <PageHeader
        title="Overview"
        description={
          activeSite
            ? `Monitor crowd activity and visitor insights in real time • ${activeSite.name} (${activeSite.city}, ${activeSite.country})`
            : 'Monitor crowd activity and visitor insights in real time.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            {sitesQuery.data && sitesQuery.data.length > 0 && (
              <div className="relative flex items-center">
                <Label htmlFor="dashboard-site-select" className="sr-only">
                  Select site
                </Label>
                <MapPin
                  className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground"
                  aria-hidden="true"
                />
                <select
                  id="dashboard-site-select"
                  value={selectedSiteId ?? ''}
                  onChange={(e) => setSelectedSiteId(e.target.value || null)}
                  className="h-9 rounded-lg border border-input bg-card pl-8 pr-3 text-sm font-medium text-foreground shadow-surface-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {sitesQuery.data.map((site) => (
                    <option key={site.siteId} value={site.siteId}>
                      {site.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <LastUpdated timestamp={latestSync > 0 ? latestSync : null} />

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRefreshAll}
              className="h-9 rounded-lg"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Refresh</span>
            </Button>
          </div>
        }
      />

      {sitesQuery.isError && (
        <ErrorState
          title="Unable to load sites"
          message={normalizeApiError(sitesQuery.error).message}
          onRetry={() => void sitesQuery.refetch()}
        />
      )}

      {/* 12-Column Responsive Dashboard Grid */}
      <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-12">
        {/* KPI Row (3 Equal-Height Cards) */}
        <div className="lg:col-span-4">
          <MetricCard
            title="Live Occupancy"
            accent="blue"
            value={
              liveOccupancySnapshot
                ? liveOccupancySnapshot.occupancy.toLocaleString()
                : null
            }
            emptyLabel="Awaiting live stream"
            subtitle="Real-time venue count (Socket.IO)"
            badge={
              liveOccupancySnapshot ? (
                <StatusBadge
                  label={isRealtimeStale ? 'Stale' : 'Live'}
                  tone={isRealtimeStale ? 'warning' : 'success'}
                />
              ) : undefined
            }
            icon={<Users className="h-4 w-4" />}
          />
        </div>

        <div className="lg:col-span-4">
          {footfallQuery.isError ? (
            <ErrorState
              title="Today's Footfall unavailable"
              message={normalizeApiError(footfallQuery.error).message}
              onRetry={() => void footfallQuery.refetch()}
              className="h-full"
            />
          ) : (
            <MetricCard
              title="Today's Footfall"
              accent="teal"
              value={
                footfallQuery.data?.hasData
                  ? footfallQuery.data.formattedFootfall
                  : null
              }
              loading={footfallQuery.isLoading || sitesQuery.isLoading}
              emptyLabel="No footfall data"
              subtitle="Total entry events"
              icon={<Activity className="h-4 w-4" />}
            />
          )}
        </div>

        <div className="lg:col-span-4">
          {dwellQuery.isError ? (
            <ErrorState
              title="Average Dwell Time unavailable"
              message={normalizeApiError(dwellQuery.error).message}
              onRetry={() => void dwellQuery.refetch()}
              className="h-full"
            />
          ) : (
            <MetricCard
              title="Average Dwell Time"
              accent="purple"
              value={
                dwellQuery.data?.hasData
                  ? dwellQuery.data.formattedAvgDwell
                  : null
              }
              loading={dwellQuery.isLoading || sitesQuery.isLoading}
              emptyLabel="No dwell data"
              subtitle={
                dwellQuery.data?.dwellRecords !== null &&
                dwellQuery.data?.dwellRecords !== undefined
                  ? `${dwellQuery.data.dwellRecords.toLocaleString()} dwell records`
                  : 'Average duration per visit'
              }
              icon={<Clock className="h-4 w-4" />}
            />
          )}
        </div>

        {/* Full-Width Occupancy Time-Series Chart */}
        <OccupancyChart
          points={occupancyVm.points}
          timezone={activeSite?.timezone ?? 'UTC'}
          loading={occupancyQuery.isLoading || sitesQuery.isLoading}
          error={
            occupancyQuery.isError
              ? normalizeApiError(occupancyQuery.error).message
              : null
          }
          isLive={realtimeStatus === 'live'}
          lastUpdated={
            occupancyQuery.dataUpdatedAt > 0
              ? occupancyQuery.dataUpdatedAt
              : null
          }
          onRetry={() => void occupancyQuery.refetch()}
          className="lg:col-span-12"
        />

        {/* Demographics Distribution + Demographics Trend (2-Column Row) */}
        <DemographicsDonutChart
          slices={demographicsVm.slices}
          total={demographicsVm.total}
          loading={demographicsQuery.isLoading || sitesQuery.isLoading}
          error={
            demographicsQuery.isError
              ? normalizeApiError(demographicsQuery.error).message
              : null
          }
          lastUpdated={
            demographicsQuery.dataUpdatedAt > 0
              ? demographicsQuery.dataUpdatedAt
              : null
          }
          onRetry={() => void demographicsQuery.refetch()}
          className="lg:col-span-5"
        />

        <DemographicsTrendChart
          points={demographicsVm.trendPoints}
          categories={demographicsVm.categories}
          timezone={activeSite?.timezone ?? 'UTC'}
          loading={demographicsQuery.isLoading || sitesQuery.isLoading}
          error={
            demographicsQuery.isError
              ? normalizeApiError(demographicsQuery.error).message
              : null
          }
          lastUpdated={
            demographicsQuery.dataUpdatedAt > 0
              ? demographicsQuery.dataUpdatedAt
              : null
          }
          onRetry={() => void demographicsQuery.refetch()}
          className="lg:col-span-7"
        />

        {/* Demographics Share + Dwell Time Distribution (2-Column Row) */}
        <DemographicsShareChart
          points={demographicsVm.trendPoints}
          categories={demographicsVm.categories}
          timezone={activeSite?.timezone ?? 'UTC'}
          loading={demographicsQuery.isLoading || sitesQuery.isLoading}
          error={
            demographicsQuery.isError
              ? normalizeApiError(demographicsQuery.error).message
              : null
          }
          lastUpdated={
            demographicsQuery.dataUpdatedAt > 0
              ? demographicsQuery.dataUpdatedAt
              : null
          }
          onRetry={() => void demographicsQuery.refetch()}
          className="lg:col-span-6"
        />

        <DwellDistributionChart
          records={entryExitQuery.data?.records ?? []}
          loading={entryExitQuery.isLoading || sitesQuery.isLoading}
          error={
            entryExitQuery.isError
              ? normalizeApiError(entryExitQuery.error).message
              : null
          }
          lastUpdated={
            entryExitQuery.dataUpdatedAt > 0
              ? entryExitQuery.dataUpdatedAt
              : null
          }
          onRetry={() => void entryExitQuery.refetch()}
          className="lg:col-span-6"
        />

        {/* Real-Time Zone Occupancy & Movement Flow (2-Column Row) */}
        <ZoneOccupancyChart
          siteId={selectedSiteId}
          zones={activeSite?.zones}
          className="lg:col-span-6"
        />

        <MovementFlowChart siteId={selectedSiteId} className="lg:col-span-6" />

        {/* Zone & Floor Live Presence + Operator Attention */}
        <div className="lg:col-span-12">
          <ZonePresencePanel
            siteId={selectedSiteId}
            zones={activeSite?.zones}
          />
        </div>

        {/* Recent Movement Activity Panel */}
        <div className="lg:col-span-12">
          <RecentActivityPanel />
        </div>
      </div>
    </section>
  );
}
