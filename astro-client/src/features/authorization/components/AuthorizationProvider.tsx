import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AuthorizationContext } from '@/features/authorization/context/authorization-context';
import { resolveAuthorizationSnapshot } from '@/features/authorization/services/authorization.service';
import type {
  AuthorizationContextValue,
  AuthorizationSnapshot,
  AuthorizationStatus,
  RouteAccessConfig,
} from '@/features/authorization/types/authorization.types';
import {
  evaluateAccess,
  hasAllPermissions,
  hasAllRoles,
  hasAnyPermission,
  hasAnyRole,
  hasPermission,
  hasRole,
  isAdminRoleSet,
  isSuperAdminRoleSet,
} from '@/features/authorization/utils/authorization.utils';
import { useAuthentication } from '@/features/authentication/hooks/useAuthentication';
import { apiClient } from '@/services/api/api-client';
import { isBackendApiError } from '@/services/api/api-error';

interface AuthorizationProviderProps {
  children: ReactNode;
}

const EMPTY_SNAPSHOT: AuthorizationSnapshot = {
  userId: null,
  email: null,
  roles: [],
  permissions: [],
  scopes: [],
  backendUser: null,
  tokenClaims: null,
  sources: [],
  lastSyncedAt: null,
  notes: [],
};

/**
 * Centralized authorization boundary mounted directly beneath AuthProvider.
 *
 * - Automatically synchronizes roles & permissions when an authenticated user session loads.
 * - Clears all cached roles/permissions immediately when user logs out or switches identity.
 * - Listens for backend 401/403 signals via ApiClient without entering retry loops.
 */
export function AuthorizationProvider({ children }: AuthorizationProviderProps) {
  const { isAuthenticated, isLoading: authLoading, user, getAccessToken } = useAuthentication();

  const [status, setStatus] = useState<AuthorizationStatus>(
    authLoading ? 'loading' : isAuthenticated ? 'loading' : 'unauthenticated',
  );
  const [snapshot, setSnapshot] = useState<AuthorizationSnapshot>(EMPTY_SNAPSHOT);
  const [error, setError] = useState<string | null>(null);
  const [errorStatusCode, setErrorStatusCode] = useState<number | null>(null);

  const activeSubjectRef = useRef<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const loadAuthorization = useCallback(async () => {
    if (!isAuthenticated || !user?.sub) {
      abortControllerRef.current?.abort();
      activeSubjectRef.current = null;
      setSnapshot(EMPTY_SNAPSHOT);
      setError(null);
      setErrorStatusCode(null);
      setStatus(authLoading ? 'loading' : 'unauthenticated');
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const requestSubject = user.sub;

    setStatus('loading');
    setError(null);
    setErrorStatusCode(null);

    try {
      const resolved = await resolveAuthorizationSnapshot({
        getAccessToken: async () => {
          const token = await getAccessToken();
          if (!token) {
            throw new Error('Access token unavailable for authorization verification.');
          }
          return token;
        },
        signal: controller.signal,
      });

      if (controller.signal.aborted || activeSubjectRef.current !== requestSubject) {
        return;
      }

      setSnapshot(resolved);
      setStatus('ready');
    } catch (err) {
      if (controller.signal.aborted) {
        return;
      }

      const statusCode = isBackendApiError(err) ? err.statusCode : null;
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to load backend authorization roles and permissions.';

      // Keep empty RBAC state on error so restricted areas never unlock accidentally
      setSnapshot(EMPTY_SNAPSHOT);
      setErrorStatusCode(statusCode);
      setError(message);
      setStatus('error');
    }
  }, [authLoading, getAccessToken, isAuthenticated, user?.sub]);

  useEffect(() => {
    if (authLoading) {
      setStatus('loading');
      return;
    }

    if (!isAuthenticated || !user?.sub) {
      abortControllerRef.current?.abort();
      activeSubjectRef.current = null;
      setSnapshot(EMPTY_SNAPSHOT);
      setError(null);
      setErrorStatusCode(null);
      setStatus('unauthenticated');
      return;
    }

    // Clear prior subject's permissions immediately if identity changed
    if (activeSubjectRef.current && activeSubjectRef.current !== user.sub) {
      setSnapshot(EMPTY_SNAPSHOT);
    }

    activeSubjectRef.current = user.sub;
    void loadAuthorization();

    return () => {
      abortControllerRef.current?.abort();
    };
  }, [authLoading, isAuthenticated, loadAuthorization, user?.sub]);

  useEffect(() => {
    return apiClient.subscribeAuthFailures((failure) => {
      if (failure.statusCode === 401) {
        setErrorStatusCode(401);
        setError(failure.message);
      }
    });
  }, []);

  const contextValue = useMemo<AuthorizationContextValue>(() => {
    const roles = snapshot.roles;
    const permissions = snapshot.permissions;
    const isLoading = authLoading || status === 'loading';
    const isReady = isAuthenticated && status === 'ready';

    return {
      status,
      isLoading,
      isReady,
      isAuthenticated,
      roles,
      permissions,
      scopes: snapshot.scopes,
      backendUser: snapshot.backendUser,
      tokenClaims: snapshot.tokenClaims,
      sources: snapshot.sources,
      notes: snapshot.notes,
      lastSyncedAt: snapshot.lastSyncedAt,
      error,
      errorStatusCode,
      isAdmin: isAuthenticated && isAdminRoleSet(roles),
      isSuperAdmin: isAuthenticated && isSuperAdminRoleSet(roles),
      hasRole: (role: string) => isAuthenticated && hasRole(roles, role),
      hasAnyRole: (required: readonly string[]) => isAuthenticated && hasAnyRole(roles, required),
      hasAllRoles: (required: readonly string[]) => isAuthenticated && hasAllRoles(roles, required),
      hasPermission: (permission: string) =>
        isAuthenticated && hasPermission(permissions, roles, permission),
      hasAnyPermission: (required: readonly string[]) =>
        isAuthenticated && hasAnyPermission(permissions, roles, required),
      hasAllPermissions: (required: readonly string[]) =>
        isAuthenticated && hasAllPermissions(permissions, roles, required),
      evaluateRouteAccess: (config: RouteAccessConfig) =>
        evaluateAccess({
          isAuthenticated,
          roles,
          permissions,
          config,
        }),
      refreshAuthorization: loadAuthorization,
    };
  }, [authLoading, error, errorStatusCode, isAuthenticated, loadAuthorization, snapshot, status]);

  return (
    <AuthorizationContext.Provider value={contextValue}>
      {children}
    </AuthorizationContext.Provider>
  );
}
