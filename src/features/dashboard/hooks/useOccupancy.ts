import { useQuery } from '@tanstack/react-query';
import { adaptUnverifiedBucketResponse } from '@/features/dashboard/adapters/analyticsAdapter';
import { fetchOccupancy } from '@/features/dashboard/api/analyticsApi';
import { queryKeys, type AnalyticsQueryKeyParams } from '@/lib/queryKeys';

export function useOccupancy(
  params: AnalyticsQueryKeyParams | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.analytics.occupancy(
      params ?? { siteId: '', fromUtc: 0, toUtc: 0 },
    ),
    queryFn: async ({ signal }) => {
      const data = await fetchOccupancy(params!, signal);
      return adaptUnverifiedBucketResponse(data);
    },
    enabled: Boolean(enabled && params?.siteId),
    staleTime: 60_000,
  });
}
