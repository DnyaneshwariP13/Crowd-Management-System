import { useQuery } from '@tanstack/react-query';
import { adaptFootfallResponse } from '@/features/dashboard/adapters/analyticsAdapter';
import { fetchFootfall } from '@/features/dashboard/api/analyticsApi';
import { queryKeys, type AnalyticsQueryKeyParams } from '@/lib/queryKeys';

export function useFootfall(
  params: AnalyticsQueryKeyParams | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.analytics.footfall(
      params ?? { siteId: '', fromUtc: 0, toUtc: 0 },
    ),
    queryFn: async ({ signal }) => {
      const data = await fetchFootfall(params!, signal);
      return adaptFootfallResponse(data);
    },
    enabled: Boolean(enabled && params?.siteId),
    staleTime: 60_000,
  });
}
