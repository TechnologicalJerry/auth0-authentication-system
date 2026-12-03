import type { ApplicationUser } from '@/types/user.types';

export type AuthorizationStatus = 'idle' | 'loading' | 'ready' | 'unauthenticated' | 'error';

export type AuthorizationSource =
  | 'backend-user'
  | 'backend-auth-me'
  | 'access-token-claims';

export interface DecodedAccessTokenClaims {
  sub?: string;
  iss?: string;
  aud?: string | string[];
  exp?: number;
  scope?: string;
  permissions: string[];
  customRoles: string[];
}

export interface AuthorizationSnapshot {
  userId: string | null;
  email: string | null;
  roles: string[];
  permissions: string[];
  scopes: string[];
  backendUser: ApplicationUser | null;
  tokenClaims: DecodedAccessTokenClaims | null;
  sources: AuthorizationSource[];
  lastSyncedAt: string | null;
  notes: string[];
}

export interface RouteAccessConfig {
  requireAuth?: boolean;
  requiredRoles?: readonly string[];
  requireAllRoles?: boolean;
  requiredPermissions?: readonly string[];
  requireAllPermissions?: boolean;
  allowSuperAdminOverride?: boolean;
}

export interface AccessEvaluationResult {
  allowed: boolean;
  reason: 'allowed' | 'unauthenticated' | 'missing-role' | 'missing-permission';
  missingRoles: string[];
  missingPermissions: string[];
}

export interface AuthorizationContextValue {
  status: AuthorizationStatus;
  isLoading: boolean;
  isReady: boolean;
  isAuthenticated: boolean;
  roles: readonly string[];
  permissions: readonly string[];
  scopes: readonly string[];
  backendUser: ApplicationUser | null;
  tokenClaims: DecodedAccessTokenClaims | null;
  sources: readonly AuthorizationSource[];
  notes: readonly string[];
  lastSyncedAt: string | null;
  error: string | null;
  errorStatusCode: number | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  hasRole: (role: string) => boolean;
  hasAnyRole: (roles: readonly string[]) => boolean;
  hasAllRoles: (roles: readonly string[]) => boolean;
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: readonly string[]) => boolean;
  hasAllPermissions: (permissions: readonly string[]) => boolean;
  evaluateRouteAccess: (config: RouteAccessConfig) => AccessEvaluationResult;
  refreshAuthorization: () => Promise<void>;
}
