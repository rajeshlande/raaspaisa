import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../hooks/auth';
import { ListSkeleton, Skeleton } from './ui';

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div className="min-h-dvh bg-white p-4 md:p-8" role="status">
        <span className="sr-only">Loading…</span>
        <div className="mx-auto max-w-3xl space-y-6" aria-hidden="true">
          <Skeleton className="h-8 w-48" />
          <ListSkeleton rows={4} />
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}
