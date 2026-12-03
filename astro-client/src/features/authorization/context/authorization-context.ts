import { createContext } from 'react';
import type { AuthorizationContextValue } from '@/features/authorization/types/authorization.types';

const defaultAuthorizationContext: AuthorizationContextValue = {
  status: 'unauthenticated',
  isLoading: false,
  isReady: false,
  isAuthenticated: false,
  roles: [],
  permissions: [],
  scopes: [],
  backendUser: null,
  tokenClaims: null,
  sources: [],
  notes: [],
  lastSyncedAt: null,
  error: null,
  errorStatusCode: null,
  isAdmin: false,
  isSuperAdmin: false,
  hasRole: () => false,
  hasAnyRole: () => false,
  hasAllRoles: () => false,
  hasPermission: () => false,
  hasAnyPermission: () => false,
  hasAllPermissions: () => false,
  evaluateRouteAccess: () => ({
    allowed: false,
    reason: 'unauthenticated',
    missingRoles: [],
    missingPermissions: [],
  }),
  refreshAuthorization: async () => {},
};

export const AuthorizationContext = createContext<AuthorizationContextValue>(
  defaultAuthorizationContext,
);
