import { useAuthorization } from '@/features/authorization/hooks/useAuthorization';

/**
 * Focused helper hook for granular permission and role checks in UI components.
 */
export function usePermissions() {
  const {
    permissions,
    roles,
    isLoading,
    isReady,
    isAdmin,
    isSuperAdmin,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    hasRole,
    hasAnyRole,
  } = useAuthorization();

  return {
    permissions,
    roles,
    isLoading,
    isReady,
    isAdmin,
    isSuperAdmin,
    can: hasPermission,
    canAny: hasAnyPermission,
    canAll: hasAllPermissions,
    hasRole,
    hasAnyRole,
  };
}
