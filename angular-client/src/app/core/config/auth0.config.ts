import type { AuthConfig } from '@auth0/auth0-angular';
import type { AppEnvironment } from '../../../environments/environment.model';
import { APP_ROUTES } from './routes.constants';

export interface Auth0ConfigValidationResult {
  readonly isStructurallyValid: boolean;
  readonly isLiveConfigured: boolean;
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
}

const PLACEHOLDER_DOMAINS = new Set(['dev-example.us.auth0.com', 'your-tenant.us.auth0.com']);
const PLACEHOLDER_CLIENT_IDS = new Set(['dev_auth0_spa_client_id', 'your_auth0_spa_client_id']);

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Validates public Auth0 environment configuration before initializing the SDK.
 */
export function validateAuth0Environment(env: AppEnvironment): Auth0ConfigValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!env.auth0.domain.trim()) {
    errors.push('Auth0 domain is required.');
  } else if (env.auth0.domain.includes('://')) {
    errors.push('Auth0 domain must be a hostname without https:// protocol.');
  }

  if (!env.auth0.clientId.trim()) {
    errors.push('Auth0 clientId is required.');
  }

  if (!env.auth0.redirectUri.trim() || !isValidHttpUrl(env.auth0.redirectUri)) {
    errors.push('Auth0 redirectUri must be a valid http(s) URL.');
  }

  if (!env.auth0.logoutUri.trim() || !isValidHttpUrl(env.auth0.logoutUri)) {
    errors.push('Auth0 logoutUri must be a valid http(s) URL.');
  }

  if (!env.auth0.audience.trim()) {
    warnings.push('Auth0 audience is empty; API access tokens may be opaque rather than JWTs.');
  }

  const isPlaceholder =
    PLACEHOLDER_DOMAINS.has(env.auth0.domain) || PLACEHOLDER_CLIENT_IDS.has(env.auth0.clientId);
  if (isPlaceholder) {
    warnings.push(
      'Placeholder Auth0 tenant values are currently active. Configure real tenant settings before testing login.',
    );
  }

  return {
    isStructurallyValid: errors.length === 0,
    isLiveConfigured: errors.length === 0 && !isPlaceholder,
    errors,
    warnings,
  };
}

/**
 * Builds AuthConfig using PKCE, strict in-memory token storage, and refresh token rotation.
 */
export function buildAuth0ClientConfig(env: AppEnvironment): AuthConfig {
  return {
    domain: env.auth0.domain,
    clientId: env.auth0.clientId,
    cacheLocation: 'memory',
    useRefreshTokens: true,
    useRefreshTokensFallback: true,
    errorPath: APP_ROUTES.AUTH_CALLBACK,
    authorizationParams: {
      redirect_uri: env.auth0.redirectUri,
      audience: env.auth0.audience || undefined,
      scope: env.auth0.scope,
    },
  };
}

/**
 * Verifies strictly that an outbound HTTP URL matches explicitly configured trusted API origins
 * and base path so bearer tokens never leak to arbitrary third-party endpoints.
 */
export function isTrustedApiUrl(requestUrl: string, env: AppEnvironment): boolean {
  const normalizedBase = env.api.baseUrl.replace(/\/+$/, '');
  if (!requestUrl.startsWith(normalizedBase)) {
    return false;
  }

  try {
    const parsedRequest = new URL(requestUrl);
    return env.api.trustedOrigins.some((origin) => {
      try {
        return new URL(origin).origin === parsedRequest.origin;
      } catch {
        return false;
      }
    });
  } catch {
    return false;
  }
}

/**
 * Prevents open-redirect vulnerabilities by allowing only safe relative internal routes.
 */
export function sanitizeReturnUrl(
  candidate: string | null | undefined,
  fallback: string = APP_ROUTES.DASHBOARD,
): string {
  if (!candidate || typeof candidate !== 'string') {
    return fallback;
  }
  const trimmed = candidate.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback;
  }
  if (trimmed.startsWith(APP_ROUTES.AUTH_CALLBACK)) {
    return fallback;
  }
  return trimmed;
}
