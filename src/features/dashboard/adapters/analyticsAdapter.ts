import type {
  DemographicSlice,
  DemographicTrendPoint,
  TimeSeriesPoint,
} from '@/components/charts/chart-types';
import type {
  DwellResponse,
  FootfallResponse,
  UnverifiedBucketResponse,
} from '@/features/dashboard/schemas/analyticsSchema';

export interface FootfallViewModel {
  siteId: string;
  fromUtc: number;
  toUtc: number;
  footfall: number | null;
  formattedFootfall: string;
  hasData: boolean;
}

export interface DwellTimeViewModel {
  siteId: string;
  fromUtc: number;
  toUtc: number;
  avgDwellMinutes: number | null;
  dwellRecords: number | null;
  formattedAvgDwell: string;
  hasData: boolean;
}

export interface UnverifiedSeriesViewModel {
  contractVerified: false;
  raw: UnverifiedBucketResponse;
  itemCount: number;
}

export interface OccupancyChartViewModel {
  points: TimeSeriesPoint[];
  hasData: boolean;
}

export interface DemographicsChartViewModel {
  slices: DemographicSlice[];
  total: number | null;
  trendPoints: DemographicTrendPoint[];
  categories: string[];
  hasDistributionData: boolean;
  hasTrendData: boolean;
}

export function adaptFootfallResponse(
  raw: FootfallResponse,
): FootfallViewModel {
  const footfall =
    typeof raw.footfall === 'number' && Number.isFinite(raw.footfall)
      ? raw.footfall
      : null;

  return {
    siteId: raw.siteId,
    fromUtc: raw.fromUtc,
    toUtc: raw.toUtc,
    footfall,
    formattedFootfall: footfall !== null ? footfall.toLocaleString() : '—',
    hasData: footfall !== null,
  };
}

export function adaptDwellResponse(raw: DwellResponse): DwellTimeViewModel {
  const avgDwellMinutes =
    typeof raw.avgDwellMinutes === 'number' &&
    Number.isFinite(raw.avgDwellMinutes)
      ? raw.avgDwellMinutes
      : null;
  const dwellRecords =
    typeof raw.dwellRecords === 'number' && Number.isFinite(raw.dwellRecords)
      ? raw.dwellRecords
      : null;

  return {
    siteId: raw.siteId,
    fromUtc: raw.fromUtc,
    toUtc: raw.toUtc,
    avgDwellMinutes,
    dwellRecords,
    formattedAvgDwell:
      avgDwellMinutes !== null ? `${avgDwellMinutes.toFixed(1)} min` : '—',
    hasData: avgDwellMinutes !== null,
  };
}

export function adaptUnverifiedBucketResponse(
  raw: UnverifiedBucketResponse,
): UnverifiedSeriesViewModel {
  const itemCount = Array.isArray(raw) ? raw.length : Object.keys(raw).length;
  return {
    contractVerified: false,
    raw,
    itemCount,
  };
}

function extractBucketArray(
  raw: UnverifiedBucketResponse,
): Record<string, unknown>[] {
  if (Array.isArray(raw)) return raw as Record<string, unknown>[];
  const record = raw as Record<string, unknown>;
  const candidateKeys = ['buckets', 'data', 'records', 'series', 'timeline'];
  for (const key of candidateKeys) {
    const val = record[key];
    if (Array.isArray(val)) {
      return val.filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) && typeof item === 'object',
      );
    }
  }
  return [];
}

function extractTimestampUtc(row: Record<string, unknown>): number | null {
  const tsKeys = ['utc', 'timestampUtc', 'timestamp', 'bucketUtc', 'time'];
  for (const key of tsKeys) {
    const val = row[key];
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    if (typeof val === 'string') {
      const parsed = Date.parse(val);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return null;
}

/**
 * Maps verified bucket arrays without fabricating missing points or treating null as 0.
 */
export function adaptOccupancySeries(
  raw: UnverifiedBucketResponse | undefined,
): OccupancyChartViewModel {
  if (!raw) return { points: [], hasData: false };
  const rows = extractBucketArray(raw);
  const points: TimeSeriesPoint[] = [];

  for (const row of rows) {
    const timestampUtc = extractTimestampUtc(row);
    if (timestampUtc === null) continue;

    const rawVal = row.avg ?? row.occupancy ?? row.count ?? row.value;
    const value =
      typeof rawVal === 'number' && Number.isFinite(rawVal) ? rawVal : null;
    points.push({ timestampUtc, value });
  }

  return {
    points,
    hasData: points.some((p) => p.value !== null),
  };
}

/**
 * Maps demographic hourly buckets into distribution slices & multi-series trends
 * without inventing categories or fabricating totals.
 */
export function adaptDemographicsData(
  raw: UnverifiedBucketResponse | undefined,
): DemographicsChartViewModel {
  if (!raw) {
    return {
      slices: [],
      total: null,
      trendPoints: [],
      categories: [],
      hasDistributionData: false,
      hasTrendData: false,
    };
  }

  const rows = extractBucketArray(raw);
  const categoryTotals = new Map<string, number>();
  const trendPoints: DemographicTrendPoint[] = [];
  const categorySet = new Set<string>();

  for (const row of rows) {
    const timestampUtc = extractTimestampUtc(row);
    const values: Record<string, number | null> = {};

    for (const [key, val] of Object.entries(row)) {
      if (
        key === 'utc' ||
        key === 'timestampUtc' ||
        key === 'timestamp' ||
        key === 'bucketUtc' ||
        key === 'time' ||
        key === 'local'
      ) {
        continue;
      }
      if (val === null || typeof val === 'number') {
        const label = key.charAt(0).toUpperCase() + key.slice(1).toLowerCase();
        categorySet.add(label);
        values[label] =
          typeof val === 'number' && Number.isFinite(val) ? val : null;
        if (typeof val === 'number' && Number.isFinite(val)) {
          categoryTotals.set(label, (categoryTotals.get(label) ?? 0) + val);
        }
      }
    }

    if (timestampUtc !== null && Object.keys(values).length > 0) {
      trendPoints.push({ timestampUtc, values });
    }
  }

  const slices: DemographicSlice[] = Array.from(categoryTotals.entries()).map(
    ([category, count]) => ({ category, count }),
  );
  const totalSum = slices.reduce((acc, s) => acc + s.count, 0);

  return {
    slices,
    total: slices.length > 0 && totalSum > 0 ? totalSum : null,
    trendPoints,
    categories: Array.from(categorySet),
    hasDistributionData: slices.length > 0 && totalSum > 0,
    hasTrendData: trendPoints.length > 0 && categorySet.size > 0,
  };
}
