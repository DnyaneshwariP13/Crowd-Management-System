import { apiClient } from '@/lib/axios';
import {
  analyticsRangeRequestSchema,
  dwellResponseSchema,
  footfallResponseSchema,
  unverifiedBucketResponseSchema,
  type AnalyticsRangeRequest,
  type DwellResponse,
  type FootfallResponse,
  type UnverifiedBucketResponse,
} from '@/features/dashboard/schemas/analyticsSchema';

export async function fetchFootfall(
  params: AnalyticsRangeRequest,
  signal?: AbortSignal,
): Promise<FootfallResponse> {
  const body = analyticsRangeRequestSchema.parse(params);
  const response = await apiClient.post<unknown>('/analytics/footfall', body, {
    signal,
  });
  return footfallResponseSchema.parse(response.data);
}

export async function fetchDwellTime(
  params: AnalyticsRangeRequest,
  signal?: AbortSignal,
): Promise<DwellResponse> {
  const body = analyticsRangeRequestSchema.parse(params);
  const response = await apiClient.post<unknown>('/analytics/dwell', body, {
    signal,
  });
  return dwellResponseSchema.parse(response.data);
}

export async function fetchOccupancy(
  params: AnalyticsRangeRequest,
  signal?: AbortSignal,
): Promise<UnverifiedBucketResponse> {
  const body = analyticsRangeRequestSchema.parse(params);
  const response = await apiClient.post<unknown>('/analytics/occupancy', body, {
    signal,
  });
  return unverifiedBucketResponseSchema.parse(response.data);
}

export async function fetchDemographics(
  params: AnalyticsRangeRequest,
  signal?: AbortSignal,
): Promise<UnverifiedBucketResponse> {
  const body = analyticsRangeRequestSchema.parse(params);
  const response = await apiClient.post<unknown>(
    '/analytics/demographics',
    body,
    { signal },
  );
  return unverifiedBucketResponseSchema.parse(response.data);
}
