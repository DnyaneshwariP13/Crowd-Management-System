import { apiClient } from '@/lib/axios';
import {
  siteSchema,
  sitesListSchema,
  type Site,
} from '@/features/sites/schemas/siteSchema';

export async function fetchSites(signal?: AbortSignal): Promise<Site[]> {
  const response = await apiClient.get<unknown>('/sites', { signal });
  return sitesListSchema.parse(response.data);
}

export async function fetchSiteById(
  siteId: string,
  signal?: AbortSignal,
): Promise<Site> {
  const response = await apiClient.get<unknown>(
    `/sites/${encodeURIComponent(siteId)}`,
    { signal },
  );
  return siteSchema.parse(response.data);
}
