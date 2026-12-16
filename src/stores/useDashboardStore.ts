import { create } from 'zustand';

export interface UtcDateRange {
  fromUtc: number;
  toUtc: number;
}

export type DateRangePreset = 'today' | '24h' | '7d';

export function getTodayUtcRange(now = Date.now()): UtcDateRange {
  const d = new Date(now);
  const startOfUtcDay = Date.UTC(
    d.getUTCFullYear(),
    d.getUTCMonth(),
    d.getUTCDate(),
    0,
    0,
    0,
    0,
  );
  return {
    fromUtc: startOfUtcDay,
    toUtc: now,
  };
}

export function getPresetUtcRange(
  preset: DateRangePreset,
  now = Date.now(),
): UtcDateRange {
  const dayMs = 24 * 60 * 60 * 1000;
  if (preset === '24h') {
    return { fromUtc: now - dayMs, toUtc: now };
  }
  if (preset === '7d') {
    return { fromUtc: now - 7 * dayMs, toUtc: now };
  }
  return getTodayUtcRange(now);
}

/**
 * Full UTC day for yesterday (00:00:00.000 UTC to 23:59:59.999 UTC)
 * so all of yesterday's hourly buckets and footfall are included.
 */
export function getYesterdayUtcRange(now = Date.now()): UtcDateRange {
  const dayMs = 24 * 60 * 60 * 1000;
  const today = getTodayUtcRange(now);
  return {
    fromUtc: today.fromUtc - dayMs,
    toUtc: today.fromUtc - 1,
  };
}

interface DashboardState {
  selectedSiteId: string | null;
  datePreset: DateRangePreset;
  dateRange: UtcDateRange;
  setSelectedSiteId: (siteId: string | null) => void;
  setDatePreset: (preset: DateRangePreset) => void;
  setDateRange: (range: UtcDateRange) => void;
  refreshDateRange: () => void;
}

export const useDashboardStore = create<DashboardState>((set, get) => ({
  selectedSiteId: null,
  datePreset: 'today',
  dateRange: getTodayUtcRange(),

  setSelectedSiteId: (selectedSiteId) => set({ selectedSiteId }),
  setDatePreset: (datePreset) =>
    set({ datePreset, dateRange: getPresetUtcRange(datePreset) }),
  setDateRange: (dateRange) => set({ dateRange }),
  refreshDateRange: () =>
    set({ dateRange: getPresetUtcRange(get().datePreset) }),
}));
