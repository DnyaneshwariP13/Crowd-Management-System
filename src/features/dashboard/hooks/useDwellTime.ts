import { useQuery } from '@tanstack/react-query';
import { adaptDwellResponse } from '@/features/dashboard/adapters/analyticsAdapter';
import { fetchDwellTime } from '@/features/dashboard/api/analyticsApi';
import { queryKeys, type AnalyticsQueryKeyParams } from '@/lib/queryKeys';

export function useDwellTime(
  params: AnalyticsQueryKeyParams | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.analytics.dwell(
      params ?? { siteId: '', fromUtc: 0, toUtc: 0 },
    ),
    queryFn: async ({ signal }) => {
      const data = await fetchDwellTime(params!, signal);
      return adaptDwellResponse(data);
    },
    enabled: Boolean(enabled && params?.siteId),
    staleTime: 60_000,
  });
}
