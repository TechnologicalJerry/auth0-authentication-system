/**
 * Shared backend API endpoint paths (relative to PUBLIC_API_BASE_URL, e.g. /api/v1).
 */
export const API_ENDPOINTS = {
  AUTH: {
    ME: '/auth/me',
    STATUS: '/auth/status',
    /**
     * CONTRACT PLACEHOLDER (Phase 1+):
     * Backend servers expose `GET /api/v1/permissions` and embed user permissions in
     * `GET /api/v1/users/me` & `GET /api/v1/auth/me`.
     */
    PERMISSIONS: '/auth/permissions',
    /**
     * MISSING BACKEND CONTRACT (Phase 3):
     * Triggers an Auth0 email verification job server-side via Management API.
     * Must NEVER be invoked directly from the frontend with Management API secrets.
     */
    RESEND_EMAIL_VERIFICATION: '/auth/verify-email/resend',
  },
  USERS: {
    ME: '/users/me',
    UPDATE_ME: '/users/me',
  },
  ACCOUNT: {
    /**
     * MISSING BACKEND CONTRACTS (Phase 3):
     * Connected identity providers and account-level preferences endpoints are prepared
     * as typed contracts until backend endpoints are added.
     */
    CONNECTIONS: '/account/connections',
    PREFERENCES: '/account/preferences',
  },
  PERMISSIONS: {
    LIST: '/permissions',
  },
} as const;
