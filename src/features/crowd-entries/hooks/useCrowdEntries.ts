import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { adaptEntryExitResponse } from '@/features/crowd-entries/adapters/entryExitAdapter';
import { fetchEntryExitRecords } from '@/features/crowd-entries/api/entryExitApi';
import { queryKeys, type EntryExitQueryKeyParams } from '@/lib/queryKeys';

export function useCrowdEntries(
  params: EntryExitQueryKeyParams | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.analytics.entryExit(
      params ?? {
        siteId: '',
        fromUtc: 0,
        toUtc: 0,
        pageNumber: 1,
        pageSize: 50,
      },
    ),
    queryFn: async ({ signal }) => {
      const data = await fetchEntryExitRecords(params!, signal);
      return adaptEntryExitResponse(data);
    },
    enabled: Boolean(enabled && params?.siteId),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}
