import { useQuery } from '@tanstack/react-query';
import { adaptUnverifiedBucketResponse } from '@/features/dashboard/adapters/analyticsAdapter';
import { fetchDemographics } from '@/features/dashboard/api/analyticsApi';
import { queryKeys, type AnalyticsQueryKeyParams } from '@/lib/queryKeys';

/**
 * Both demographic distribution (PIE) and hourly trend (time-series)
 * are served by the single POST /api/analytics/demographics endpoint.
 */
export function useDemographics(
  params: AnalyticsQueryKeyParams | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.analytics.demographics(
      params ?? { siteId: '', fromUtc: 0, toUtc: 0 },
    ),
    queryFn: async ({ signal }) => {
      const data = await fetchDemographics(params!, signal);
      return adaptUnverifiedBucketResponse(data);
    },
    enabled: Boolean(enabled && params?.siteId),
    staleTime: 60_000,
  });
}
