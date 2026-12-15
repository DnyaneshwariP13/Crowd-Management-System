import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { http, HttpResponse, delay } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { AppProviders } from '@/app/providers';
import { routes } from '@/app/router';
import { apiClient } from '@/lib/axios';
import { queryClient } from '@/lib/queryClient';
import { server } from '@/test/mocks/server';
import { registerLogoutCleanup, useAuthStore } from '@/stores/useAuthStore';

const API_BASE = 'https://hiring-dev.internal.kloudspot.com/api';

function renderAt(initialEntry: string) {
  const memoryRouter = createMemoryRouter(routes, {
    initialEntries: [initialEntry],
  });

  return render(
    <AppProviders>
      <RouterProvider router={memoryRouter} />
    </AppProviders>,
  );
}

describe('Phase 4: Authentication & Session Management', () => {
  afterEach(() => {
    useAuthStore.setState({
      token: null,
      isInitialized: true,
      sessionEndReason: null,
    });
    queryClient.clear();
  });

  it('validates form input and blocks submission when fields are invalid', async () => {
    const loginSpy = vi.fn();
    server.use(
      http.post(`${API_BASE}/auth/login`, () => {
        loginSpy();
        return HttpResponse.json({ token: 'mock-jwt' });
      }),
    );

    renderAt('/login');

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'invalid-email' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(
      await screen.findByText(/enter a valid email address/i),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(/password is required/i),
    ).toBeInTheDocument();
    expect(loginSpy).not.toHaveBeenCalled();
  });

  it('toggles password visibility', () => {
    renderAt('/login');

    const passwordInput = screen.getByLabelText(/^password$/i);
    const toggleBtn = screen.getByRole('button', { name: /show password/i });

    expect(passwordInput).toHaveAttribute('type', 'password');
    fireEvent.click(toggleBtn);
    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(
      screen.getByRole('button', { name: /hide password/i }),
    ).toBeInTheDocument();
  });

  it('handles loading state and prevents duplicate submissions', async () => {
    let callCount = 0;
    server.use(
      http.post(`${API_BASE}/auth/login`, async () => {
        callCount += 1;
        await delay(120);
        return HttpResponse.json({ token: 'mock-jwt-token' });
      }),
    );

    renderAt('/login');

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'operator@kloudspot.com' },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: 'secret-pass' },
    });

    const submitButton = screen.getByRole('button', { name: /sign in/i });
    fireEvent.click(submitButton);
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /signing in/i }),
      ).toBeDisabled();
    });

    expect(
      await screen.findByRole('heading', { name: /^overview$/i }),
    ).toBeInTheDocument();
    expect(callCount).toBe(1);
    expect(useAuthStore.getState().token).toBe('mock-jwt-token');
  });

  it('displays sanitized error on invalid credentials (401)', async () => {
    server.use(
      http.post(`${API_BASE}/auth/login`, () =>
        HttpResponse.json({ message: 'Bad credentials' }, { status: 401 }),
      ),
    );

    renderAt('/login');

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'operator@kloudspot.com' },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: 'wrong-pass' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(
      await screen.findByText(/invalid email or password/i),
    ).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBeNull();
  });

  it('redirects authenticated users away from /login (PublicOnlyRoute)', async () => {
    useAuthStore.getState().setSession('active-jwt');
    renderAt('/login');

    expect(
      await screen.findByRole('heading', { name: /^overview$/i }),
    ).toBeInTheDocument();
  });

  it('redirects unauthenticated users from protected routes and restores target after login', async () => {
    server.use(
      http.post(`${API_BASE}/auth/login`, () =>
        HttpResponse.json({ token: 'restored-jwt' }),
      ),
    );

    renderAt('/crowd-entries');

    expect(
      await screen.findByRole('heading', { name: /welcome back/i }),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'operator@kloudspot.com' },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: 'secret-pass' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(
      await screen.findByRole('heading', { name: /crowd entries/i }),
    ).toBeInTheDocument();
  });

  it('clears session, query cache, and invokes Socket.IO cleanup on logout', async () => {
    const cleanupSpy = vi.fn();
    const unregister = registerLogoutCleanup(cleanupSpy);

    useAuthStore.getState().setSession('active-jwt');
    queryClient.setQueryData(['sites'], [{ siteId: 'SITE-1' }]);

    renderAt('/dashboard');
    await screen.findByRole('heading', { name: /^overview$/i });

    fireEvent.click(screen.getByRole('button', { name: /user account menu/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /sign out/i }));

    expect(
      await screen.findByRole('heading', { name: /welcome back/i }),
    ).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBeNull();
    expect(queryClient.getQueryData(['sites'])).toBeUndefined();
    expect(cleanupSpy).toHaveBeenCalledTimes(1);

    unregister();
  });

  it('handles 401 unauthorized API responses as session expiration', async () => {
    const cleanupSpy = vi.fn();
    const unregister = registerLogoutCleanup(cleanupSpy);

    server.use(
      http.get(`${API_BASE}/sites`, () =>
        HttpResponse.json({ errorMessage: 'Unauthorized' }, { status: 401 }),
      ),
    );

    useAuthStore.getState().setSession('expired-jwt');
    queryClient.setQueryData(['sites'], [{ siteId: 'SITE-1' }]);

    renderAt('/dashboard');
    await screen.findByRole('heading', { name: /^overview$/i });

    await act(async () => {
      await expect(apiClient.get('/sites')).rejects.toThrow();
    });

    expect(
      await screen.findByText(/your session has expired/i),
    ).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBeNull();
    expect(queryClient.getQueryData(['sites'])).toBeUndefined();
    expect(cleanupSpy).toHaveBeenCalledTimes(1);

    unregister();
  });
});
