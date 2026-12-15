import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '@/app/providers';
import { routes } from '@/app/router';
import { adaptEntryExitResponse } from '@/features/crowd-entries/adapters/entryExitAdapter';
import * as entryExitApi from '@/features/crowd-entries/api/entryExitApi';
import { useCrowdEntries } from '@/features/crowd-entries/hooks/useCrowdEntries';
import { queryClient } from '@/lib/queryClient';
import { useAuthStore } from '@/stores/useAuthStore';
import { server } from '@/test/mocks/server';

const API_BASE = 'https://hiring-dev.internal.kloudspot.com/api';

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  };
}

function renderEntriesPage(initialEntry = '/crowd-entries') {
  useAuthStore.getState().setSession('valid-jwt');
  const memoryRouter = createMemoryRouter(routes, {
    initialEntries: [initialEntry],
  });
  return render(
    <AppProviders>
      <RouterProvider router={memoryRouter} />
    </AppProviders>,
  );
}

const SITES_FIXTURE = [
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
    name: 'Abu Dhabi Plaza',
    timezone: 'Asia/Dubai',
    country: 'UAE',
    city: 'Abu Dhabi',
    zones: [],
  },
];

describe('Entry-exit adapter & useCrowdEntries hook', () => {
  it('adapts nullable exit/dwell fields, omitted gender, and zero dwell minutes', () => {
    const adapted = adaptEntryExitResponse({
      siteId: 'SITE-1',
      totalRecords: 2,
      totalPages: 1,
      pageNumber: 1,
      pageSize: 50,
      records: [
        {
          personId: 'P-1',
          personName: 'Visitor A',
          zoneId: 'Z-1',
          zoneName: 'Lobby',
          severity: 'low',
          entryUtc: 1000,
          entryLocal: '10:00:00',
          exitUtc: null,
          exitLocal: null,
          dwellMinutes: null,
        },
        {
          personId: 'P-2',
          personName: 'Visitor B',
          gender: 'Female',
          zoneId: 'Z-2',
          zoneName: 'Gate',
          severity: 'high',
          entryUtc: 1000,
          entryLocal: '10:00:00',
          exitUtc: 1000,
          exitLocal: '10:00:00',
          dwellMinutes: 0,
        },
      ],
    });

    expect(adapted.records[0]).toMatchObject({
      gender: '—',
      isInside: true,
      statusLabel: 'Inside',
      exitLocal: '—',
      formattedDwell: '—',
    });
    expect(adapted.records[1]).toMatchObject({
      gender: 'Female',
      isInside: false,
      statusLabel: 'Exited',
      formattedDwell: '0.0 min',
    });
  });

  it('fetches paginated entry-exit records via MSW', async () => {
    server.use(
      http.post(`${API_BASE}/analytics/entry-exit`, () =>
        HttpResponse.json({
          siteId: 'SITE-1',
          totalRecords: 1,
          totalPages: 1,
          pageNumber: 1,
          pageSize: 50,
          records: [
            {
              personId: 'P-1',
              personName: 'Visitor A',
              zoneId: 'Z-1',
              zoneName: 'Lobby',
              severity: 'medium',
              entryUtc: 1000,
              entryLocal: '10:00:00',
              exitUtc: 2000,
              exitLocal: '10:15:00',
              dwellMinutes: 15,
            },
          ],
        }),
      ),
    );

    const { result } = renderHook(
      () =>
        useCrowdEntries({
          siteId: 'SITE-1',
          fromUtc: 1000,
          toUtc: 2000,
          pageNumber: 1,
          pageSize: 50,
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.totalRecords).toBe(1);
    expect(result.current.data?.records[0]?.formattedDwell).toBe('15.0 min');
  });
});

describe('Phase 7: CrowdEntriesPage integration (MSW)', () => {
  afterEach(() => {
    useAuthStore.setState({
      token: null,
      isInitialized: true,
      sessionEndReason: null,
    });
    queryClient.clear();
  });

  it('shows loading skeleton, renders records, and handles pagination & pageSize changes', async () => {
    const receivedBodies: Array<Record<string, unknown>> = [];

    server.use(
      http.get(`${API_BASE}/sites`, () => HttpResponse.json(SITES_FIXTURE)),
      http.post(`${API_BASE}/analytics/entry-exit`, async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>;
        receivedBodies.push(body);
        await delay(30);
        const page = Number(body.pageNumber ?? 1);
        const size = Number(body.pageSize ?? 50);

        return HttpResponse.json({
          siteId: String(body.siteId),
          totalRecords: 75,
          totalPages: 2,
          pageNumber: page,
          pageSize: size,
          records: [
            {
              personId: `P-${page}`,
              personName: `Visitor Page ${page}`,
              zoneId: 'Z-1',
              zoneName: 'Main Gate',
              severity: 'low',
              entryUtc: 1000,
              entryLocal: '09:00:00',
              exitUtc: page === 1 ? null : 2000,
              exitLocal: page === 1 ? null : '09:20:00',
              dwellMinutes: page === 1 ? null : 20,
            },
          ],
        });
      }),
    );

    renderEntriesPage('/crowd-entries');

    expect(
      await screen.findByRole('status', { name: /loading table data/i }),
    ).toBeInTheDocument();

    expect(await screen.findByText('Visitor Page 1')).toBeInTheDocument();
    expect(screen.getAllByText('Inside').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('75')).toBeInTheDocument();

    const prevBtn = screen.getByRole('button', { name: /previous page/i });
    const nextBtn = screen.getByRole('button', { name: /next page/i });
    expect(prevBtn).toBeDisabled();
    expect(nextBtn).not.toBeDisabled();

    // Navigate to page 2
    fireEvent.click(nextBtn);
    expect(await screen.findByText('Visitor Page 2')).toBeInTheDocument();
    expect(screen.getByText('Exited')).toBeInTheDocument();
    expect(screen.getByText('20.0 min')).toBeInTheDocument();

    // Change page size -> resets pageNumber to 1
    fireEvent.change(screen.getByLabelText(/rows/i), {
      target: { value: '25' },
    });
    await waitFor(() => {
      const lastBody = receivedBodies[receivedBodies.length - 1];
      expect(lastBody?.pageSize).toBe(25);
      expect(lastBody?.pageNumber).toBe(1);
    });

    // Change site filter -> resets pageNumber to 1
    fireEvent.change(screen.getByLabelText(/select site/i), {
      target: { value: 'SITE-2' },
    });
    await waitFor(() => {
      const lastBody = receivedBodies[receivedBodies.length - 1];
      expect(lastBody?.siteId).toBe('SITE-2');
      expect(lastBody?.pageNumber).toBe(1);
    });
  });

  it('renders empty state when backend returns 0 records', async () => {
    server.use(
      http.get(`${API_BASE}/sites`, () => HttpResponse.json(SITES_FIXTURE)),
      http.post(`${API_BASE}/analytics/entry-exit`, () =>
        HttpResponse.json({
          siteId: 'SITE-1',
          totalRecords: 0,
          totalPages: 0,
          pageNumber: 1,
          pageSize: 50,
          records: [],
        }),
      ),
    );

    renderEntriesPage('/crowd-entries');
    expect(
      await screen.findByText(/no entry records found/i),
    ).toBeInTheDocument();
  });

  it('renders error state on API failure and recovers on Retry', async () => {
    let shouldFail = true;
    server.use(
      http.get(`${API_BASE}/sites`, () => HttpResponse.json(SITES_FIXTURE)),
      http.post(`${API_BASE}/analytics/entry-exit`, () => {
        if (shouldFail) {
          return HttpResponse.json(
            { errorMessage: 'Entries service error' },
            { status: 400 },
          );
        }
        return HttpResponse.json({
          siteId: 'SITE-1',
          totalRecords: 1,
          totalPages: 1,
          pageNumber: 1,
          pageSize: 50,
          records: [
            {
              personId: 'P-1',
              personName: 'Recovered Visitor',
              zoneId: 'Z-1',
              zoneName: 'Lobby',
              severity: 'low',
              entryUtc: 1000,
              entryLocal: '10:00:00',
              exitUtc: 2000,
              exitLocal: '10:10:00',
              dwellMinutes: 10,
            },
          ],
        });
      }),
    );

    renderEntriesPage('/crowd-entries');

    expect(
      await screen.findByText(/unable to load crowd entries/i),
    ).toBeInTheDocument();

    shouldFail = false;
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));

    expect(await screen.findByText('Recovered Visitor')).toBeInTheDocument();
  });

  it('cancels obsolete in-flight requests on rapid page navigation', async () => {
    const capturedSignals: AbortSignal[] = [];
    const originalFetch = entryExitApi.fetchEntryExitRecords;
    const fetchSpy = vi
      .spyOn(entryExitApi, 'fetchEntryExitRecords')
      .mockImplementation((params, signal) => {
        if (signal) capturedSignals.push(signal);
        return originalFetch(params, signal);
      });

    server.use(
      http.get(`${API_BASE}/sites`, () => HttpResponse.json(SITES_FIXTURE)),
      http.post(`${API_BASE}/analytics/entry-exit`, async ({ request }) => {
        await delay(100);
        const body = (await request.json()) as Record<string, unknown>;
        const page = Number(body.pageNumber ?? 1);
        return HttpResponse.json({
          siteId: 'SITE-1',
          totalRecords: 150,
          totalPages: 3,
          pageNumber: page,
          pageSize: 50,
          records: [
            {
              personId: `P-${page}`,
              personName: `Visitor ${page}`,
              zoneId: 'Z-1',
              zoneName: 'Lobby',
              severity: 'low',
              entryUtc: 1000,
              entryLocal: '10:00:00',
              exitUtc: 2000,
              exitLocal: '10:10:00',
              dwellMinutes: 10,
            },
          ],
        });
      }),
    );

    renderEntriesPage('/crowd-entries?siteId=SITE-1&page=1');
    expect(await screen.findByText('Visitor 1')).toBeInTheDocument();

    // Trigger page 2 fetch, then immediately change date range while page 2 is in flight
    fireEvent.click(screen.getByRole('button', { name: /next page/i }));
    await waitFor(() =>
      expect(capturedSignals.length).toBeGreaterThanOrEqual(2),
    );

    const inFlightSignal = capturedSignals[1];
    fireEvent.change(screen.getByLabelText(/date range/i), {
      target: { value: '24h' },
    });

    await waitFor(() => expect(inFlightSignal?.aborted).toBe(true));
    fetchSpy.mockRestore();
  });

  it('filters current page visitors by Inside only and Exited only', async () => {
    server.use(
      http.get(`${API_BASE}/sites`, () => HttpResponse.json(SITES_FIXTURE)),
      http.post(`${API_BASE}/analytics/entry-exit`, () =>
        HttpResponse.json({
          siteId: 'SITE-1',
          totalRecords: 2,
          totalPages: 1,
          pageNumber: 1,
          pageSize: 50,
          records: [
            {
              personId: 'P-1',
              personName: 'Active Visitor',
              zoneId: 'Z-1',
              zoneName: 'Lobby',
              severity: 'low',
              entryUtc: 1000,
              entryLocal: '10:00:00',
              exitUtc: null,
              exitLocal: null,
              dwellMinutes: null,
            },
            {
              personId: 'P-2',
              personName: 'Departed Visitor',
              zoneId: 'Z-1',
              zoneName: 'Lobby',
              severity: 'low',
              entryUtc: 1000,
              entryLocal: '09:00:00',
              exitUtc: 2000,
              exitLocal: '09:30:00',
              dwellMinutes: 30,
            },
          ],
        }),
      ),
    );

    renderEntriesPage('/crowd-entries?siteId=SITE-1');
    expect(await screen.findByText('Active Visitor')).toBeInTheDocument();
    expect(screen.getByText('Departed Visitor')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/visitor status/i), {
      target: { value: 'inside' },
    });
    expect(screen.getByText('Active Visitor')).toBeInTheDocument();
    expect(screen.queryByText('Departed Visitor')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/visitor status/i), {
      target: { value: 'exited' },
    });
    expect(screen.queryByText('Active Visitor')).not.toBeInTheDocument();
    expect(screen.getByText('Departed Visitor')).toBeInTheDocument();
  });
});
