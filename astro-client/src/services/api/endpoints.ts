/**
 * Shared backend API endpoint paths (relative to PUBLIC_API_BASE_URL, e.g. /api/v1).
 * Note: PUBLIC_API_BASE_URL already includes `/api/v1` in default configuration;
 * paths below map cleanly against that base URL.
 */
export const API_ENDPOINTS = {
  AUTH: {
    ME: '/auth/me',
    STATUS: '/auth/status',
    /**
     * CONTRACT NOTE (Phase 1):
     * Planned frontend contract endpoint `GET /api/v1/auth/permissions`.
     * Existing backend services currently expose `GET /api/v1/permissions` (catalog)
     * and include user permissions inside `GET /api/v1/users/me` and `GET /api/v1/auth/me`.
     * Preserved as a documented placeholder until Phase 2/3 backend alignment.
     */
    PERMISSIONS: '/auth/permissions',
  },
  USERS: {
    ME: '/users/me',
    UPDATE_ME: '/users/me',
  },
  PERMISSIONS: {
    LIST: '/permissions',
  },
} as const;
