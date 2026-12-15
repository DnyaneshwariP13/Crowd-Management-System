import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getSafeRedirectPath } from '@/features/auth/utils/safeRedirect';
import { useAuthStore } from '@/stores/useAuthStore';

export function PublicOnlyRoute() {
  const token = useAuthStore((state) => state.token);
  const location = useLocation();

  if (token) {
    const target = getSafeRedirectPath(
      (location.state as { from?: string } | null)?.from,
    );
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}
