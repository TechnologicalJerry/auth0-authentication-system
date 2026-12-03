import type { ReactNode } from 'react';
import { useAuthorization } from '@/features/authorization/hooks/useAuthorization';

interface RoleGuardProps {
  role?: string;
  roles?: readonly string[];
  requireAll?: boolean;
  fallback?: ReactNode;
  loadingFallback?: ReactNode;
  children: ReactNode;
}

/**
 * Conditionally renders UI based on verified user roles.
 * Defaults to fail-closed behavior while loading or when unauthenticated.
 */
export function RoleGuard({
  role,
  roles = [],
  requireAll = false,
  fallback = null,
  loadingFallback = null,
  children,
}: RoleGuardProps) {
  const { isAuthenticated, isLoading, hasRole, hasAnyRole, hasAllRoles } = useAuthorization();

  if (isLoading) {
    return <>{loadingFallback}</>;
  }

  if (!isAuthenticated) {
    return <>{fallback}</>;
  }

  const targetRoles = role ? [role, ...roles] : roles;
  if (targetRoles.length === 0) {
    return <>{children}</>;
  }

  const permitted =
    targetRoles.length === 1 && targetRoles[0]
      ? hasRole(targetRoles[0])
      : requireAll
        ? hasAllRoles(targetRoles)
        : hasAnyRole(targetRoles);

  return <>{permitted ? children : fallback}</>;
}
