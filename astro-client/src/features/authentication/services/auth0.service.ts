import {
  AuthenticationError,
  GenericError,
  InvalidConfigurationError,
  MissingRefreshTokenError,
  NetworkError,
  OAuthError,
  TimeoutError,
  type User,
} from '@auth0/auth0-react';
import { appConfig } from '@/lib/config/app.config';
import { APP_ROUTES } from '@/lib/constants/routes';
import {
  AUTH_ERROR_CODES,
  AUTH_ERROR_MESSAGES,
  DEFAULT_POST_LOGIN_ROUTE,
  POST_LOGIN_RETURN_KEY,
  type AuthErrorCode,
} from '../constants/auth.constants';
import type { Auth0UserProfile, AuthErrorInfo } from '../types/auth.types';

/**
 * Validates and sanitizes post-login/post-logout redirect paths to prevent open redirects.
 * Only relative internal paths starting with a single `/` are permitted.
 */
export function sanitizeReturnTo(
  target?: string | null,
  fallback: string = DEFAULT_POST_LOGIN_ROUTE,
): string {
  if (!target || typeof target !== 'string') {
    return fallback;
  }

  const trimmed = target.trim();

  // Reject empty strings, protocol-relative URLs (//evil.com), backslashes, or schemes (http:, javascript:)
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\') ||
    trimmed.includes('://')
  ) {
    return fallback;
  }

  // Prevent looping back into callback route after auth finishes
  if (trimmed.startsWith(APP_ROUTES.AUTH_CALLBACK)) {
    return fallback;
  }

  return trimmed;
}

/**
 * Resolves a safe same-origin logout URL verified against window.location.origin.
 */
export function getSafeLogoutUrl(preferredPath?: string): string {
  const safePath = sanitizeReturnTo(preferredPath, APP_ROUTES.HOME);
  if (typeof window === 'undefined') {
    return safePath;
  }
  return new URL(safePath, window.location.origin).toString();
}

/**
 * Checks if the current browser URL contains Auth0 OAuth callback parameters (`code` or `error` + `state`).
 */
export function hasOAuthCallbackParams(search?: string): boolean {
  const query = search ?? (typeof window !== 'undefined' ? window.location.search : '');
  if (!query) return false;
  const params = new URLSearchParams(query);
  return (params.has('code') || params.has('error')) && params.has('state');
}

/**
 * Checks if the current browser URL explicitly carries an OAuth error parameter.
 */
export function getUrlOAuthError(search?: string): AuthErrorInfo | null {
  const query = search ?? (typeof window !== 'undefined' ? window.location.search : '');
  if (!query) return null;
  const params = new URLSearchParams(query);
  const errorParam = params.get('error');
  if (!errorParam) return null;

  return mapAuthError({ error: errorParam });
}

export function storePendingReturnTo(path?: string): void {
  if (typeof window === 'undefined') return;
  const safePath = sanitizeReturnTo(path, DEFAULT_POST_LOGIN_ROUTE);
  try {
    window.sessionStorage.setItem(POST_LOGIN_RETURN_KEY, safePath);
  } catch {
    // Ignore storage restrictions
  }
}

export function consumePendingReturnTo(fallback: string = DEFAULT_POST_LOGIN_ROUTE): string {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.sessionStorage.getItem(POST_LOGIN_RETURN_KEY);
    window.sessionStorage.removeItem(POST_LOGIN_RETURN_KEY);
    return sanitizeReturnTo(raw, fallback);
  } catch {
    return fallback;
  }
}

/**
 * Validates public Auth0 runtime configuration without throwing during static rendering.
 */
export function checkAuth0Configuration(): { valid: boolean; reason?: string } {
  if (!appConfig.auth0.isConfigured) {
    return {
      valid: false,
      reason: AUTH_ERROR_MESSAGES.INVALID_CONFIGURATION,
    };
  }
  return { valid: true };
}

/**
 * Normalizes Auth0 user claims cleanly and handles optional attributes safely.
 */
export function normalizeAuth0User(user?: User): Auth0UserProfile | null {
  if (!user || !user.sub) {
    return null;
  }

  return {
    sub: user.sub,
    name: typeof user.name === 'string' && user.name.trim() ? user.name : null,
    givenName: typeof user.given_name === 'string' && user.given_name.trim() ? user.given_name : null,
    familyName:
      typeof user.family_name === 'string' && user.family_name.trim() ? user.family_name : null,
    nickname: typeof user.nickname === 'string' && user.nickname.trim() ? user.nickname : null,
    email: typeof user.email === 'string' && user.email.trim() ? user.email : null,
    emailVerified: Boolean(user.email_verified),
    picture: typeof user.picture === 'string' && user.picture.trim() ? user.picture : null,
    updatedAt: typeof user.updated_at === 'string' ? user.updated_at : null,
  };
}

/**
 * Maps Auth0 SDK, OAuth2, and network exceptions into safe user-facing messages.
 * Never logs or exposes tokens, authorization codes, or personal secrets.
 */
export function mapAuthError(
  error: unknown,
  fallbackCode: AuthErrorCode = AUTH_ERROR_CODES.UNKNOWN_ERROR,
): AuthErrorInfo {
  const rawCode = extractErrorCode(error);
  const mappedCode = resolveAuthErrorCode(error, rawCode, fallbackCode);

  console.warn('[auth0] Authentication event/error handled:', { code: mappedCode });

  return {
    code: mappedCode,
    message: AUTH_ERROR_MESSAGES[mappedCode],
    requiresReauth:
      mappedCode === AUTH_ERROR_CODES.LOGIN_REQUIRED ||
      mappedCode === AUTH_ERROR_CODES.CONSENT_REQUIRED ||
      mappedCode === AUTH_ERROR_CODES.SESSION_EXPIRED,
  };
}

function extractErrorCode(error: unknown): string | null {
  if (!error || typeof error !== 'object') {
    return null;
  }
  if ('error' in error && typeof error.error === 'string') {
    return error.error;
  }
  if ('code' in error && typeof error.code === 'string') {
    return error.code;
  }
  return null;
}

function resolveAuthErrorCode(
  error: unknown,
  rawCode: string | null,
  fallbackCode: AuthErrorCode,
): AuthErrorCode {
  if (error instanceof InvalidConfigurationError || rawCode === 'invalid_configuration') {
    return AUTH_ERROR_CODES.INVALID_CONFIGURATION;
  }
  if (error instanceof TimeoutError || rawCode === 'timeout') {
    return AUTH_ERROR_CODES.TIMEOUT_ERROR;
  }
  if (error instanceof NetworkError || rawCode === 'network_error') {
    return AUTH_ERROR_CODES.NETWORK_ERROR;
  }
  if (error instanceof MissingRefreshTokenError) {
    return AUTH_ERROR_CODES.SESSION_EXPIRED;
  }
  if (rawCode === 'access_denied' || rawCode === 'cancelled') {
    return AUTH_ERROR_CODES.LOGIN_CANCELLED;
  }
  if (rawCode === 'login_required') {
    return AUTH_ERROR_CODES.LOGIN_REQUIRED;
  }
  if (rawCode === 'consent_required' || rawCode === 'interaction_required') {
    return AUTH_ERROR_CODES.CONSENT_REQUIRED;
  }
  if (rawCode === 'expired_token' || rawCode === 'invalid_grant') {
    return AUTH_ERROR_CODES.SESSION_EXPIRED;
  }
  if (error instanceof OAuthError || error instanceof AuthenticationError) {
    return AUTH_ERROR_CODES.OAUTH_ERROR;
  }
  if (error instanceof GenericError && error.error === 'cancelled') {
    return AUTH_ERROR_CODES.LOGIN_CANCELLED;
  }
  return fallbackCode;
}
