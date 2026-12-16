import { useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Download,
  MapPin,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LastUpdated } from '@/components/common/LastUpdated';
import { TableSkeleton } from '@/components/common/TableSkeleton';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { CrowdEntriesTable } from '@/features/crowd-entries/components/CrowdEntriesTable';
import { useCrowdEntries } from '@/features/crowd-entries/hooks/useCrowdEntries';
import { useSites } from '@/features/sites/hooks/useSites';
import { normalizeApiError } from '@/lib/apiError';
import { queryClient } from '@/lib/queryClient';
import { getTodayUtcRange } from '@/stores/useDashboardStore';

type DatePreset = 'today' | '24h' | '7d';
type StatusFilter = 'all' | 'inside' | 'exited';

const VALID_PAGE_SIZES = new Set([10, 25, 50, 100]);

function getUtcRangeForPreset(preset: DatePreset, now = Date.now()) {
  if (preset === '24h') {
    return { fromUtc: now - 24 * 60 * 60 * 1000, toUtc: now };
  }
  if (preset === '7d') {
    return { fromUtc: now - 7 * 24 * 60 * 60 * 1000, toUtc: now };
  }
  return getTodayUtcRange(now);
}

function parsePositiveInt(raw: string | null, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : fallback;
}

export function CrowdEntriesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const sitesQuery = useSites();

  const urlSiteId = searchParams.get('siteId');
  const rawPreset = searchParams.get('range');
  const datePreset: DatePreset =
    rawPreset === '24h' || rawPreset === '7d' ? rawPreset : 'today';
  const rawStatus = searchParams.get('status');
  const statusFilter: StatusFilter =
    rawStatus === 'inside' || rawStatus === 'exited' ? rawStatus : 'all';

  const pageNumber = parsePositiveInt(searchParams.get('page'), 1);
  const rawPageSize = parsePositiveInt(searchParams.get('pageSize'), 50);
  const pageSize = VALID_PAGE_SIZES.has(rawPageSize) ? rawPageSize : 50;

  useEffect(() => {
    if (!urlSiteId && sitesQuery.data && sitesQuery.data.length > 0) {
      const next = new URLSearchParams(searchParams);
      next.set('siteId', sitesQuery.data[0]!.siteId);
      setSearchParams(next, { replace: true });
    }
  }, [urlSiteId, sitesQuery.data, searchParams, setSearchParams]);

  const activeSiteId = urlSiteId ?? sitesQuery.data?.[0]?.siteId ?? null;

  const dateRange = useMemo(
    () => getUtcRangeForPreset(datePreset),
    [datePreset],
  );

  const queryParams = useMemo(
    () =>
      activeSiteId
        ? {
            siteId: activeSiteId,
            fromUtc: dateRange.fromUtc,
            toUtc: dateRange.toUtc,
            pageNumber,
            pageSize,
          }
        : null,
    [activeSiteId, dateRange.fromUtc, dateRange.toUtc, pageNumber, pageSize],
  );

  const entriesQuery = useCrowdEntries(queryParams);

  const filteredRecords = useMemo(() => {
    const records = entriesQuery.data?.records ?? [];
    if (statusFilter === 'inside') return records.filter((r) => r.isInside);
    if (statusFilter === 'exited') return records.filter((r) => !r.isInside);
    return records;
  }, [entriesQuery.data?.records, statusFilter]);

  const updateParams = (updates: Record<string, string>) => {
    void queryClient.cancelQueries({ queryKey: ['analytics', 'entry-exit'] });
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(updates)) {
      next.set(k, v);
    }
    setSearchParams(next);
  };

  const handleSiteChange = (nextSiteId: string) => {
    updateParams({ siteId: nextSiteId, page: '1' });
  };

  const handleRangeChange = (nextRange: DatePreset) => {
    updateParams({ range: nextRange, page: '1' });
  };

  const handlePageSizeChange = (nextSize: number) => {
    updateParams({ pageSize: String(nextSize), page: '1' });
  };

  const handleStatusFilterChange = (nextStatus: StatusFilter) => {
    updateParams({ status: nextStatus });
  };

  const handlePageChange = (nextPage: number) => {
    updateParams({ page: String(nextPage) });
  };

  const handleExportCsv = () => {
    if (filteredRecords.length === 0) return;
    const sanitizeCell = (raw: string) => {
      const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
      return `"${safe.replaceAll('"', '""')}"`;
    };
    const header = [
      'Visitor Name',
      'Gender',
      'Zone',
      'Status',
      'Entry Time',
      'Exit Time',
      'Dwell Time',
    ].join(',');
    const rows = filteredRecords.map((r) =>
      [
        r.personName,
        r.gender,
        r.zoneName,
        r.statusLabel,
        r.entryLocal,
        r.exitLocal,
        r.formattedDwell,
      ]
        .map(sanitizeCell)
        .join(','),
    );
    const csv = [header, ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `crowdsense-entries-page-${pageNumber}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-6" aria-label="Crowd entries">
      <PageHeader
        title="Crowd Entries"
        description="Track visitor movement, entry and exit records, and dwell time."
        actions={
          <div className="flex items-center gap-2.5">
            <LastUpdated
              timestamp={
                entriesQuery.dataUpdatedAt > 0
                  ? entriesQuery.dataUpdatedAt
                  : null
              }
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              disabled={filteredRecords.length === 0}
              className="h-9 rounded-lg"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void entriesQuery.refetch()}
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

      {/* Filter Bar Above Table (Backend-Supported Controls) */}
      <Card className="shadow-surface-sm">
        <CardContent className="flex flex-wrap items-end gap-4 p-4 sm:px-6">
          <div className="flex items-center gap-2 self-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Filters</span>
          </div>

          {sitesQuery.data && sitesQuery.data.length > 0 && (
            <div className="flex min-w-[180px] flex-col gap-1.5">
              <Label
                htmlFor="entries-site-select"
                className="text-xs text-muted-foreground"
              >
                Select site
              </Label>
              <div className="relative flex items-center">
                <MapPin
                  className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground"
                  aria-hidden="true"
                />
                <select
                  id="entries-site-select"
                  value={activeSiteId ?? ''}
                  onChange={(e) => handleSiteChange(e.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-background pl-8 pr-3 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {sitesQuery.data.map((site) => (
                    <option key={site.siteId} value={site.siteId}>
                      {site.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="flex min-w-[170px] flex-col gap-1.5">
            <Label
              htmlFor="entries-range-select"
              className="text-xs text-muted-foreground"
            >
              Date range
            </Label>
            <div className="relative flex items-center">
              <Calendar
                className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              <select
                id="entries-range-select"
                value={datePreset}
                onChange={(e) =>
                  handleRangeChange(e.target.value as DatePreset)
                }
                className="h-9 w-full rounded-lg border border-input bg-background pl-8 pr-3 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="today">Today (UTC)</option>
                <option value="24h">Last 24 hours</option>
                <option value="7d">Last 7 days</option>
              </select>
            </div>
          </div>

          <div className="flex min-w-[140px] flex-col gap-1.5">
            <Label
              htmlFor="entries-status-select"
              className="text-xs text-muted-foreground"
            >
              Visitor status
            </Label>
            <select
              id="entries-status-select"
              value={statusFilter}
              onChange={(e) =>
                handleStatusFilterChange(e.target.value as StatusFilter)
              }
              className="h-9 rounded-lg border border-input bg-background px-3 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">All visitors</option>
              <option value="inside">Inside only</option>
              <option value="exited">Exited only</option>
            </select>
          </div>

          <div className="flex min-w-[120px] flex-col gap-1.5">
            <Label
              htmlFor="entries-toolbar-page-size"
              className="text-xs text-muted-foreground"
            >
              Page size
            </Label>
            <select
              id="entries-toolbar-page-size"
              value={pageSize}
              onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              className="h-9 rounded-lg border border-input bg-background px-3 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {[10, 25, 50, 100].map((opt) => (
                <option key={opt} value={opt}>
                  {opt} rows
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-surface-sm">
        <CardHeader className="p-5 pb-3 sm:p-6 sm:pb-3">
          <CardTitle className="text-base font-semibold tracking-tight sm:text-[17px]">
            Visitor Entry &amp; Exit Log
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5 pt-2 sm:p-6 sm:pt-2">
          {sitesQuery.isLoading || entriesQuery.isLoading ? (
            <TableSkeleton rows={6} columns={7} />
          ) : entriesQuery.isError ? (
            <ErrorState
              title="Unable to load crowd entries"
              message={normalizeApiError(entriesQuery.error).message}
              onRetry={() => void entriesQuery.refetch()}
            />
          ) : !entriesQuery.data || entriesQuery.data.records.length === 0 ? (
            <EmptyState
              title="No entry records found"
              description="No visitor entry or exit records matched the selected site and time range."
            />
          ) : filteredRecords.length === 0 ? (
            <EmptyState
              title={`No ${statusFilter} visitors on this page`}
              description="Switch the visitor status filter back to All visitors or navigate to another page."
            />
          ) : (
            <CrowdEntriesTable
              records={filteredRecords}
              pageNumber={entriesQuery.data.pageNumber}
              pageSize={entriesQuery.data.pageSize}
              totalPages={entriesQuery.data.totalPages}
              totalRecords={entriesQuery.data.totalRecords}
              isFetching={entriesQuery.isFetching}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
            />
          )}
        </CardContent>
      </Card>
    </section>
  );
}
