import { useQuery } from '@tanstack/react-query';
import { fetchSiteById, fetchSites } from '@/features/sites/api/sitesApi';
import { queryKeys } from '@/lib/queryKeys';

export function useSites(enabled = true) {
  return useQuery({
    queryKey: queryKeys.sites.all(),
    queryFn: ({ signal }) => fetchSites(signal),
    staleTime: 5 * 60_000,
    enabled,
  });
}

export function useSiteDetail(siteId: string | null) {
  return useQuery({
    queryKey: queryKeys.sites.detail(siteId ?? ''),
    queryFn: ({ signal }) => fetchSiteById(siteId!, signal),
    staleTime: 5 * 60_000,
    enabled: Boolean(siteId),
  });
}
