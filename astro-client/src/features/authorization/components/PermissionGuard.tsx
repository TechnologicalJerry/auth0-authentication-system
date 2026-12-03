import type { ReactNode } from 'react';
import { useAuthorization } from '@/features/authorization/hooks/useAuthorization';

interface PermissionGuardProps {
  permission?: string;
  permissions?: readonly string[];
  requireAll?: boolean;
  fallback?: ReactNode;
  loadingFallback?: ReactNode;
  children: ReactNode;
}

/**
 * Conditionally renders UI elements based on granular backend/Auth0 permissions.
 * Automatically respects SUPER_ADMIN wildcard access via AuthorizationProvider.
 */
export function PermissionGuard({
  permission,
  permissions = [],
  requireAll = false,
  fallback = null,
  loadingFallback = null,
  children,
}: PermissionGuardProps) {
  const { isAuthenticated, isLoading, hasPermission, hasAnyPermission, hasAllPermissions } =
    useAuthorization();

  if (isLoading) {
    return <>{loadingFallback}</>;
  }

  if (!isAuthenticated) {
    return <>{fallback}</>;
  }

  const targetPermissions = permission ? [permission, ...permissions] : permissions;
  if (targetPermissions.length === 0) {
    return <>{children}</>;
  }

  const permitted =
    targetPermissions.length === 1 && targetPermissions[0]
      ? hasPermission(targetPermissions[0])
      : requireAll
        ? hasAllPermissions(targetPermissions)
        : hasAnyPermission(targetPermissions);

  return <>{permitted ? children : fallback}</>;
}
