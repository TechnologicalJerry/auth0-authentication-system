import { appConfig } from '@/lib/config/app.config';

export const API_DEFAULT_TIMEOUT_MS = 15_000;

/**
 * Canonical REST API route map aligned with the shared backend architecture
 * (express-server, nest-server, fastify-server, hono-server).
 *
 * All paths are relative to PUBLIC_API_BASE_URL (default: http://localhost:3000/api/v1).
 */
export const API_PATHS = {
  AUTH_STATUS: '/auth/status',
  AUTH_ME: '/auth/me',
  /**
   * Placeholder contract requested for dedicated permission lookup.
   * Currently not exposed as a standalone endpoint on the backend servers;
   * effective permissions are resolved via GET /users/me, GET /auth/me, and access token claims.
   */
  AUTH_PERMISSIONS_PLACEHOLDER: '/auth/permissions',

  USERS: '/users',
  CURRENT_USER: '/users/me',
  /**
   * Placeholder contracts for split user role/permission sub-resources.
   * Current backends embed roles and permissions directly in GET /users/me.
   */
  CURRENT_USER_ROLES_PLACEHOLDER: '/users/me/roles',
  CURRENT_USER_PERMISSIONS_PLACEHOLDER: '/users/me/permissions',

  ROLES: '/roles',
  PERMISSIONS: '/permissions',

  ADMIN_DASHBOARD: '/admin/dashboard',
  ADMIN_USERS_STATS: '/admin/users/statistics',
  ADMIN_ROLES_STATS: '/admin/roles/statistics',
  AUDIT_LOGS: '/audit-logs',

  // Phase 3 optional backend account contracts (graceful 404 handling when absent)
  RESEND_VERIFICATION: '/auth/verify-email/resend',
  CONNECTED_ACCOUNTS: '/account/connections',
  ACCOUNT_PREFERENCES: '/account/preferences',
} as const;

export type ApiEndpointContractStatus = 'implemented' | 'pending-backend';

export interface ApiContractMetadata {
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  status: ApiEndpointContractStatus;
  description: string;
}

export const API_CONTRACT_REGISTRY: readonly ApiContractMetadata[] = [
  {
    path: API_PATHS.AUTH_STATUS,
    method: 'GET',
    status: 'implemented',
    description: 'Inspect backend Auth0 integration status and issuer/audience configuration.',
  },
  {
    path: API_PATHS.AUTH_ME,
    method: 'GET',
    status: 'implemented',
    description: 'Inspect backend-verified JWT identity, scopes, roles, and permissions.',
  },
  {
    path: API_PATHS.CURRENT_USER,
    method: 'GET',
    status: 'implemented',
    description: 'Fetch JIT-provisioned ApplicationUser with assigned roles and effective permissions.',
  },
  {
    path: API_PATHS.CURRENT_USER,
    method: 'PATCH',
    status: 'implemented',
    description: 'Update mutable self-service profile fields (firstName, lastName, displayName, profilePicture).',
  },
  {
    path: API_PATHS.USERS,
    method: 'GET',
    status: 'implemented',
    description: 'Admin-only paginated user directory (requires users:read).',
  },
  {
    path: API_PATHS.ROLES,
    method: 'GET',
    status: 'implemented',
    description: 'Admin/authorized role catalog listing (requires roles:read).',
  },
  {
    path: API_PATHS.PERMISSIONS,
    method: 'GET',
    status: 'implemented',
    description: 'Permission catalog listing (requires permissions:read).',
  },
  {
    path: API_PATHS.ADMIN_DASHBOARD,
    method: 'GET',
    status: 'implemented',
    description: 'Administrative overview metrics (requires dashboard:read / ADMIN+).',
  },
  {
    path: API_PATHS.AUTH_PERMISSIONS_PLACEHOLDER,
    method: 'GET',
    status: 'pending-backend',
    description: 'Dedicated permissions endpoint not yet implemented on backends; fallback uses /users/me and /auth/me.',
  },
  {
    path: API_PATHS.CURRENT_USER_ROLES_PLACEHOLDER,
    method: 'GET',
    status: 'pending-backend',
    description: 'Split /users/me/roles endpoint not implemented; backend /users/me includes roles[].',
  },
  {
    path: API_PATHS.CURRENT_USER_PERMISSIONS_PLACEHOLDER,
    method: 'GET',
    status: 'pending-backend',
    description: 'Split /users/me/permissions endpoint not implemented; backend /users/me includes permissions[].',
  },
];

export function resolveApiBaseUrl(override?: string): string {
  const base = (override ?? appConfig.api.baseUrl).trim();
  return base.replace(/\/+$/, '');
}
