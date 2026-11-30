import type { AuthState } from '@/types/auth.types';
import { appConfig } from '@/lib/config/app.config';

/**
 * Initial client-side authentication state prior to Phase 2 Auth0 React SDK hydration.
 */
export const INITIAL_AUTH_STATE: AuthState = {
  status: 'unauthenticated',
  isAuthenticated: false,
  isLoading: false,
  identity: null,
  roles: [],
  permissions: [],
  error: null,
};

/**
 * Architectural blueprint for Phase 2 Auth0 React SDK integration.
 *
 * Important Security Invariants:
 * 1. Auth0 Universal Login using Authorization Code Flow with PKCE.
 * 2. Tokens live strictly in-memory via Auth0 React SDK (`cacheLocation: 'memory'`).
 * 3. Refresh tokens are rotated by Auth0 when supported, never stored in localStorage.
 * 4. Astro SSR renders public/shell markup; verified sessions require client token checks
 *    and backend JWT validation on every protected API call.
 */
export const AUTH_ARCHITECTURE_BLUEPRINT = {
  provider: 'Auth0 Universal Login',
  grantType: 'Authorization Code Flow with PKCE',
  sdkTarget: '@auth0/auth0-react (Phase 2)',
  tokenStorage: appConfig.auth0.cacheLocation,
  refreshTokensSupported: appConfig.auth0.useRefreshTokens,
  customPasswordBackend: false,
} as const;
