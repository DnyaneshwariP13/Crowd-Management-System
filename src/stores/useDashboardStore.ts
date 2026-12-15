import { create } from 'zustand';

export interface UtcDateRange {
  fromUtc: number;
  toUtc: number;
}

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

interface DashboardState {
  selectedSiteId: string | null;
  dateRange: UtcDateRange;
  setSelectedSiteId: (siteId: string | null) => void;
  setDateRange: (range: UtcDateRange) => void;
  refreshDateRange: () => void;
}

export const useDashboardStore = create<DashboardState>((set) => ({
  selectedSiteId: null,
  dateRange: getTodayUtcRange(),

  setSelectedSiteId: (selectedSiteId) => set({ selectedSiteId }),
  setDateRange: (dateRange) => set({ dateRange }),
  refreshDateRange: () => set({ dateRange: getTodayUtcRange() }),
}));
