import type { PermissionName } from '../lib/constants/permissions';
import type { SystemRoleName } from '../lib/constants/roles';

/**
 * Auth0 Universal Login + Authorization Code Flow with PKCE settings.
 * Client secrets are intentionally excluded from frontend configuration.
 */
export interface Auth0ClientConfig {
  domain: string;
  clientId: string;
  audience: string;
  redirectUri: string;
  useRefreshTokens: boolean;
  cacheLocation: 'memory';
}

export type AuthStatus = 'unauthenticated' | 'authenticating' | 'authenticated' | 'error';

export interface AuthenticatedIdentity {
  sub: string;
  issuer: string;
  audience?: string | string[];
  scopes: string[];
  permissions: PermissionName[] | string[];
  roles: SystemRoleName[] | string[];
  claims?: Record<string, unknown>;
}

/**
 * Frontend authentication state prepared for Auth0 React SDK integration in Phase 2.
 */
export interface AuthState {
  status: AuthStatus;
  isAuthenticated: boolean;
  isLoading: boolean;
  identity: AuthenticatedIdentity | null;
  roles: string[];
  permissions: string[];
  error: string | null;
}

export type TokenProvider = () => Promise<string | null>;
