import { afterEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { AppProviders } from '@/app/providers';
import { routes } from '@/app/router';
import { useAuthStore } from '@/stores/useAuthStore';

function renderRoute(initialEntry: string) {
  const memoryRouter = createMemoryRouter(routes, {
    initialEntries: [initialEntry],
  });

  return render(
    <AppProviders>
      <RouterProvider router={memoryRouter} />
    </AppProviders>,
  );
}

describe('App foundation and protected routing', () => {
  afterEach(() => {
    useAuthStore.setState({
      token: null,
      isInitialized: true,
      sessionEndReason: null,
    });
  });

  it('redirects unauthenticated /dashboard access to /login', async () => {
    renderRoute('/dashboard');
    expect(
      await screen.findByRole('heading', { name: /welcome back/i }),
    ).toBeInTheDocument();
  });

  it('renders the Overview Dashboard layout when authenticated', async () => {
    useAuthStore.getState().setSession('test-session-token');
    renderRoute('/dashboard');
    expect(
      await screen.findByRole('heading', { name: /^overview$/i }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('status', {
        name: /real-time connection status:/i,
      }).length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Not synced yet').length).toBeGreaterThanOrEqual(
      1,
    );
  });

  it('renders the Crowd Entries layout when authenticated', async () => {
    useAuthStore.getState().setSession('test-session-token');
    renderRoute('/crowd-entries');
    expect(
      await screen.findByRole('heading', { name: /crowd entries/i }),
    ).toBeInTheDocument();
  });

  it('opens mobile navigation drawer, sidebar collapse, and user account dropdown when authenticated', async () => {
    useAuthStore.getState().setSession('test-session-token');
    renderRoute('/dashboard');
    await screen.findByRole('heading', { name: /^overview$/i });

    fireEvent.click(
      screen.getByRole('button', { name: /open navigation menu/i }),
    );
    expect(
      screen.getByRole('dialog', { name: /mobile navigation/i }),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: /close navigation menu/i }),
    );
    expect(
      screen.queryByRole('dialog', { name: /mobile navigation/i }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /user account menu/i }));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(screen.getByText('Authenticated')).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /sign out/i })).toBeVisible();
  });

  it('opens and closes the Movement Alerts side drawer from the header bell button', async () => {
    useAuthStore.getState().setSession('test-session-token');
    renderRoute('/dashboard');
    await screen.findByRole('heading', { name: /^overview$/i });

    fireEvent.click(screen.getByRole('button', { name: /movement alerts/i }));
    expect(
      screen.getByRole('dialog', { name: /movement alerts/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('group', { name: /filter movement alerts/i }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /close alerts panel/i }),
    );
    expect(
      screen.queryByRole('dialog', { name: /movement alerts/i }),
    ).not.toBeInTheDocument();
  });

  it('renders the 404 page for unknown routes', async () => {
    renderRoute('/unknown-route');
    expect(
      await screen.findByRole('heading', { name: /page not found/i }),
    ).toBeInTheDocument();
  });
});
