import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import {
  adaptDwellResponse,
  adaptFootfallResponse,
  adaptUnverifiedBucketResponse,
} from '@/features/dashboard/adapters/analyticsAdapter';
import { useDemographics } from '@/features/dashboard/hooks/useDemographics';
import { useDwellTime } from '@/features/dashboard/hooks/useDwellTime';
import { useFootfall } from '@/features/dashboard/hooks/useFootfall';
import { useOccupancy } from '@/features/dashboard/hooks/useOccupancy';
import { useSites } from '@/features/sites/hooks/useSites';
import { shouldRetryQuery } from '@/lib/apiError';
import { server } from '@/test/mocks/server';

const API_BASE = 'https://hiring-dev.internal.kloudspot.com/api';

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        retry: shouldRetryQuery,
      },
    },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  };
}

describe('Analytics adapters', () => {
  it('handles zero, null, and missing footfall values', () => {
    expect(
      adaptFootfallResponse({
        siteId: 'SITE-1',
        fromUtc: 1000,
        toUtc: 2000,
        footfall: 0,
      }),
    ).toMatchObject({ footfall: 0, formattedFootfall: '0', hasData: true });

    expect(
      adaptFootfallResponse({
        siteId: 'SITE-1',
        fromUtc: 1000,
        toUtc: 2000,
        footfall: null,
      }),
    ).toMatchObject({ footfall: null, formattedFootfall: '—', hasData: false });
  });

  it('handles zero and null dwell time values', () => {
    expect(
      adaptDwellResponse({
        siteId: 'SITE-1',
        fromUtc: 1000,
        toUtc: 2000,
        avgDwellMinutes: 0,
        dwellRecords: 0,
      }),
    ).toMatchObject({
      avgDwellMinutes: 0,
      dwellRecords: 0,
      formattedAvgDwell: '0.0 min',
      hasData: true,
    });

    expect(
      adaptDwellResponse({
        siteId: 'SITE-1',
        fromUtc: 1000,
        toUtc: 2000,
        avgDwellMinutes: null,
        dwellRecords: null,
      }),
    ).toMatchObject({
      avgDwellMinutes: null,
      formattedAvgDwell: '—',
      hasData: false,
    });
  });

  it('marks unverified occupancy/demographics payloads honestly', () => {
    expect(adaptUnverifiedBucketResponse([])).toEqual({
      contractVerified: false,
      raw: [],
      itemCount: 0,
    });
  });
});

describe('Analytics & Sites TanStack Query hooks (MSW)', () => {
  const params = { siteId: 'SITE-AE-DXB-001', fromUtc: 1000, toUtc: 2000 };

  it('fetches and adapts dwell time and footfall', async () => {
    server.use(
      http.post(`${API_BASE}/analytics/dwell`, () =>
        HttpResponse.json({
          siteId: params.siteId,
          fromUtc: params.fromUtc,
          toUtc: params.toUtc,
          avgDwellMinutes: 18.45,
          dwellRecords: 42,
        }),
      ),
      http.post(`${API_BASE}/analytics/footfall`, () =>
        HttpResponse.json({
          siteId: params.siteId,
          fromUtc: params.fromUtc,
          toUtc: params.toUtc,
          footfall: 1250,
        }),
      ),
    );

    const wrapper = createWrapper();
    const dwellHook = renderHook(() => useDwellTime(params), { wrapper });
    const footfallHook = renderHook(() => useFootfall(params), { wrapper });

    await waitFor(() => expect(dwellHook.result.current.isSuccess).toBe(true));
    await waitFor(() =>
      expect(footfallHook.result.current.isSuccess).toBe(true),
    );

    expect(dwellHook.result.current.data?.formattedAvgDwell).toBe('18.4 min');
    expect(footfallHook.result.current.data?.footfall).toBe(1250);
  });

  it('fetches occupancy, demographics, and sites', async () => {
    server.use(
      http.post(`${API_BASE}/analytics/occupancy`, () => HttpResponse.json([])),
      http.post(`${API_BASE}/analytics/demographics`, () =>
        HttpResponse.json({}),
      ),
      http.get(`${API_BASE}/sites`, () =>
        HttpResponse.json([
          {
            siteId: 'SITE-AE-DXB-001',
            name: 'Dubai Mall',
            timezone: 'Asia/Dubai',
            country: 'UAE',
            city: 'Dubai',
            zones: [
              {
                zoneId: 'Z-1',
                name: 'Main Atrium',
                securityLevel: 'medium',
              },
            ],
          },
        ]),
      ),
    );

    const wrapper = createWrapper();
    const occHook = renderHook(() => useOccupancy(params), { wrapper });
    const demoHook = renderHook(() => useDemographics(params), { wrapper });
    const sitesHook = renderHook(() => useSites(), { wrapper });

    await waitFor(() => expect(occHook.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(demoHook.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(sitesHook.result.current.isSuccess).toBe(true));

    expect(occHook.result.current.data?.contractVerified).toBe(false);
    expect(demoHook.result.current.data?.contractVerified).toBe(false);
    expect(sitesHook.result.current.data?.[0]?.name).toBe('Dubai Mall');
  });

  it('does not retry 401 errors and isolates query failure state', async () => {
    let attempts = 0;
    server.use(
      http.post(`${API_BASE}/analytics/footfall`, () => {
        attempts += 1;
        return HttpResponse.json(
          { errorMessage: 'Unauthorized' },
          { status: 401 },
        );
      }),
    );

    const wrapper = createWrapper();
    const { result } = renderHook(() => useFootfall(params), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(attempts).toBe(1);
  });
});
