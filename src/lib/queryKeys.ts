export interface AnalyticsQueryKeyParams {
  siteId: string;
  fromUtc: number;
  toUtc: number;
}

export interface EntryExitQueryKeyParams extends AnalyticsQueryKeyParams {
  pageNumber: number;
  pageSize: number;
}

export const queryKeys = {
  sites: {
    all: () => ['sites'] as const,
    detail: (siteId: string) => ['sites', siteId] as const,
  },
  analytics: {
    all: () => ['analytics'] as const,
    dwell: (params: AnalyticsQueryKeyParams) =>
      ['analytics', 'dwell', params] as const,
    footfall: (params: AnalyticsQueryKeyParams) =>
      ['analytics', 'footfall', params] as const,
    occupancy: (params: AnalyticsQueryKeyParams) =>
      ['analytics', 'occupancy', params] as const,
    demographics: (params: AnalyticsQueryKeyParams) =>
      ['analytics', 'demographics', params] as const,
    entryExit: (params: EntryExitQueryKeyParams) =>
      ['analytics', 'entry-exit', params] as const,
  },
} as const;
