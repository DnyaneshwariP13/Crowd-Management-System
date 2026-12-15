import { lazy, Suspense, type ReactNode } from 'react';
import {
  createBrowserRouter,
  Navigate,
  type RouteObject,
} from 'react-router-dom';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { AppShell } from '@/components/layout/AppShell';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';
import { PublicOnlyRoute } from '@/features/auth/components/PublicOnlyRoute';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { NotFoundPage } from '@/app/NotFoundPage';

const DashboardPage = lazy(() =>
  import('@/features/dashboard/pages/DashboardPage').then((m) => ({
    default: m.DashboardPage,
  })),
);

const CrowdEntriesPage = lazy(() =>
  import('@/features/crowd-entries/pages/CrowdEntriesPage').then((m) => ({
    default: m.CrowdEntriesPage,
  })),
);

function RouteFallback() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading page">
      <LoadingSkeleton className="h-10 w-64" />
      <LoadingSkeleton className="h-64 w-full" />
    </div>
  );
}

function withSuspense(node: ReactNode) {
  return <Suspense fallback={<RouteFallback />}>{node}</Suspense>;
}

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <Navigate to="/dashboard" replace />,
  },
  {
    element: <PublicOnlyRoute />,
    children: [
      {
        path: '/login',
        element: <LoginPage />,
      },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppShell />,
        children: [
          {
            path: '/dashboard',
            element: withSuspense(<DashboardPage />),
          },
          {
            path: '/crowd-entries',
            element: withSuspense(<CrowdEntriesPage />),
          },
        ],
      },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
];

export const router = createBrowserRouter(routes);
