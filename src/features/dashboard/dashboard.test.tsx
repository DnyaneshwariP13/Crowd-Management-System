import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { AppProviders } from '@/app/providers';
import { routes } from '@/app/router';
import { useSocketStore } from '@/features/realtime/socket.store';
import { queryClient } from '@/lib/queryClient';
import { server } from '@/test/mocks/server';
import { useAuthStore } from '@/stores/useAuthStore';
import { useDashboardStore } from '@/stores/useDashboardStore';

const API_BASE = 'https://hiring-dev.internal.kloudspot.com/api';

vi.mock('@/components/charts/echarts', () => ({
  echarts: {
    init: () => ({
      setOption: vi.fn(),
      resize: vi.fn(),
      dispose: vi.fn(),
    }),
  },
}));

function renderDashboard() {
  useAuthStore.getState().setSession('valid-jwt');
  const memoryRouter = createMemoryRouter(routes, {
    initialEntries: ['/dashboard'],
  });
  return render(
    <AppProviders>
      <RouterProvider router={memoryRouter} />
    </AppProviders>,
  );
}

describe('Phase 6: Overview Dashboard integration (MSW)', () => {
  afterEach(() => {
    useAuthStore.setState({
      token: null,
      isInitialized: true,
      sessionEndReason: null,
    });
    useDashboardStore.setState({ selectedSiteId: null });
    queryClient.clear();
  });

  it('renders KPI cards and empty chart states when backend returns empty buckets', async () => {
    server.use(
      http.get(`${API_BASE}/sites`, () =>
        HttpResponse.json([
          {
            siteId: 'SITE-AE-DXB-001',
            name: 'Dubai Mall',
            timezone: 'Asia/Dubai',
            country: 'UAE',
            city: 'Dubai',
            zones: [],
          },
        ]),
      ),
      http.post(`${API_BASE}/analytics/footfall`, () =>
        HttpResponse.json({
          siteId: 'SITE-AE-DXB-001',
          fromUtc: 1000,
          toUtc: 2000,
          footfall: 0,
        }),
      ),
      http.post(`${API_BASE}/analytics/dwell`, () =>
        HttpResponse.json({
          siteId: 'SITE-AE-DXB-001',
          fromUtc: 1000,
          toUtc: 2000,
          avgDwellMinutes: 22.5,
          dwellRecords: 18,
        }),
      ),
      http.post(`${API_BASE}/analytics/occupancy`, () => HttpResponse.json([])),
      http.post(`${API_BASE}/analytics/demographics`, () =>
        HttpResponse.json([]),
      ),
    );

    renderDashboard();

    expect(
      await screen.findByText(/Dubai Mall \(Dubai, UAE\)/i),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('22.5 min')).toBeInTheDocument();
    });
    expect(screen.getByText(/18 dwell records/i)).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('Awaiting live stream')).toBeInTheDocument();
    expect(
      screen.getByText(
        /no occupancy timeline data available for the selected range/i,
      ),
    ).toBeInTheDocument();
  });

  it('isolates individual widget failures without crashing the dashboard', async () => {
    server.use(
      http.get(`${API_BASE}/sites`, () =>
        HttpResponse.json([
          {
            siteId: 'SITE-AE-DXB-001',
            name: 'Dubai Mall',
            timezone: 'Asia/Dubai',
            country: 'UAE',
            city: 'Dubai',
            zones: [],
          },
        ]),
      ),
      http.post(`${API_BASE}/analytics/footfall`, () =>
        HttpResponse.json(
          { errorMessage: 'Footfall service unavailable' },
          { status: 400 },
        ),
      ),
      http.post(`${API_BASE}/analytics/dwell`, () =>
        HttpResponse.json({
          siteId: 'SITE-AE-DXB-001',
          fromUtc: 1000,
          toUtc: 2000,
          avgDwellMinutes: 14.2,
          dwellRecords: 9,
        }),
      ),
      http.post(`${API_BASE}/analytics/occupancy`, () => HttpResponse.json([])),
      http.post(`${API_BASE}/analytics/demographics`, () =>
        HttpResponse.json([]),
      ),
    );

    renderDashboard();

    await waitFor(() => {
      expect(
        screen.getByText(/today's footfall unavailable/i),
      ).toBeInTheDocument();
    });
    expect(screen.getByText('14.2 min')).toBeInTheDocument();
  });

  it('updates Live Occupancy KPI from Socket.IO store and switches sites', async () => {
    server.use(
      http.get(`${API_BASE}/sites`, () =>
        HttpResponse.json([
          {
            siteId: 'SITE-1',
            name: 'Dubai Mall',
            timezone: 'Asia/Dubai',
            country: 'UAE',
            city: 'Dubai',
            zones: [],
          },
          {
            siteId: 'SITE-2',
            name: 'Marina Walk',
            timezone: 'Asia/Dubai',
            country: 'UAE',
            city: 'Dubai',
            zones: [],
          },
        ]),
      ),
      http.post(`${API_BASE}/analytics/footfall`, async ({ request }) => {
        const body = (await request.json()) as { siteId: string };
        return HttpResponse.json({
          siteId: body.siteId,
          fromUtc: 1000,
          toUtc: 2000,
          footfall: body.siteId === 'SITE-1' ? 100 : 250,
        });
      }),
      http.post(`${API_BASE}/analytics/dwell`, () =>
        HttpResponse.json({
          siteId: 'SITE-1',
          fromUtc: 1000,
          toUtc: 2000,
          avgDwellMinutes: 15,
          dwellRecords: 5,
        }),
      ),
      http.post(`${API_BASE}/analytics/occupancy`, () => HttpResponse.json([])),
      http.post(`${API_BASE}/analytics/demographics`, () =>
        HttpResponse.json([]),
      ),
    );

    renderDashboard();
    expect(await screen.findByText('100')).toBeInTheDocument();

    act(() => {
      useSocketStore.getState().recordLiveOccupancy('SITE-1', {
        siteId: 'SITE-1',
        occupancy: 73,
        timestampUtc: 5000,
      });
    });
    expect(await screen.findByText('73')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/select site/i), {
      target: { value: 'SITE-2' },
    });
    expect(await screen.findByText('250')).toBeInTheDocument();
  });
});
