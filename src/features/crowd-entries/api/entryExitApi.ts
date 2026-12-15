import { apiClient } from '@/lib/axios';
import {
  entryExitRequestSchema,
  entryExitResponseSchema,
  type EntryExitRequest,
  type EntryExitResponse,
} from '@/features/crowd-entries/schemas/entryExitSchema';

export async function fetchEntryExitRecords(
  params: EntryExitRequest,
  signal?: AbortSignal,
): Promise<EntryExitResponse> {
  const body = entryExitRequestSchema.parse(params);
  const response = await apiClient.post<unknown>(
    '/analytics/entry-exit',
    body,
    {
      signal,
    },
  );
  return entryExitResponseSchema.parse(response.data);
}
