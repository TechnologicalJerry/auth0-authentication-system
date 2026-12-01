import { APP_ROUTES } from '@/lib/constants/routes';

export const AUTH0_SCOPES = 'openid profile email';

export const DEFAULT_POST_LOGIN_ROUTE = APP_ROUTES.DASHBOARD;
export const DEFAULT_LOGOUT_RETURN_ROUTE = APP_ROUTES.HOME;

/**
 * Storage key for temporary session-only post-login destination within the current tab.
 * Contains only an internal route path (never tokens or PII).
 */
export const POST_LOGIN_RETURN_KEY = 'astro_auth_return_to';

export const AUTH_ERROR_CODES = {
  INVALID_CONFIGURATION: 'INVALID_CONFIGURATION',
  LOGIN_CANCELLED: 'LOGIN_CANCELLED',
  LOGIN_REQUIRED: 'LOGIN_REQUIRED',
  CONSENT_REQUIRED: 'CONSENT_REQUIRED',
  OAUTH_ERROR: 'OAUTH_ERROR',
  CALLBACK_ERROR: 'CALLBACK_ERROR',
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT_ERROR: 'TIMEOUT_ERROR',
  TOKEN_RETRIEVAL_FAILED: 'TOKEN_RETRIEVAL_FAILED',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  LOGOUT_FAILED: 'LOGOUT_FAILED',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
} as const;

export type AuthErrorCode = (typeof AUTH_ERROR_CODES)[keyof typeof AUTH_ERROR_CODES];

export const AUTH_ERROR_MESSAGES: Record<AuthErrorCode, string> = {
  INVALID_CONFIGURATION:
    'Authentication is not configured yet. Please check your Auth0 environment variables.',
  LOGIN_CANCELLED: 'Sign-in was cancelled before completion. You can try again whenever ready.',
  LOGIN_REQUIRED: 'Your session requires interactive sign-in. Please sign in again.',
  CONSENT_REQUIRED: 'Additional authorization consent is required to continue.',
  OAUTH_ERROR: 'The identity provider could not complete authentication.',
  CALLBACK_ERROR: 'We could not finalize your authentication callback. Please try signing in again.',
  NETWORK_ERROR: 'Network error communicating with the authentication provider. Check your connection.',
  TIMEOUT_ERROR: 'Authentication request timed out. Please try again.',
  TOKEN_RETRIEVAL_FAILED: 'Unable to obtain an access token for your session.',
  SESSION_EXPIRED: 'Your session has expired. Please sign in again.',
  LOGOUT_FAILED: 'Unable to complete sign-out cleanly. Please reload or try again.',
  UNKNOWN_ERROR: 'An unexpected authentication error occurred. Please try again.',
};
