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
  AUTH_PERMISSIONS_PLACEHOLDER: '/auth/permissions',

  USERS: '/users',
  CURRENT_USER: '/users/me',
  CURRENT_USER_ROLES_PLACEHOLDER: '/users/me/roles',
  CURRENT_USER_PERMISSIONS_PLACEHOLDER: '/users/me/permissions',

  ROLES: '/roles',
  PERMISSIONS: '/permissions',

  ADMIN_DASHBOARD: '/admin/dashboard',
  ADMIN_USERS_STATS: '/admin/users/statistics',
  ADMIN_ROLES_STATS: '/admin/roles/statistics',
  AUDIT_LOGS: '/audit-logs',

  // Phase 5 typed session management placeholders (pending backend implementation)
  CURRENT_USER_SESSIONS_PLACEHOLDER: '/users/me/sessions',
  ADMIN_SESSIONS_PLACEHOLDER: '/admin/sessions',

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
    description: 'Update self-service profile fields (firstName, lastName, displayName, profilePicture).',
  },
  {
    path: API_PATHS.USERS,
    method: 'GET',
    status: 'implemented',
    description: 'Paginated user directory supporting search and status/role filters (users:read).',
  },
  {
    path: `${API_PATHS.USERS}/:id`,
    method: 'PATCH',
    status: 'implemented',
    description: 'Admin update user metadata and activation/block flags (users:update).',
  },
  {
    path: `${API_PATHS.USERS}/:id/status`,
    method: 'PATCH',
    status: 'implemented',
    description: 'Admin activate, deactivate, or block/unblock user account (users:update).',
  },
  {
    path: `${API_PATHS.USERS}/:id/roles`,
    method: 'POST',
    status: 'implemented',
    description: 'Assign an RBAC role to a user (roles:assign).',
  },
  {
    path: `${API_PATHS.USERS}/:id/roles/:roleId`,
    method: 'DELETE',
    status: 'implemented',
    description: 'Revoke an RBAC role from a user (roles:assign).',
  },
  {
    path: API_PATHS.ROLES,
    method: 'GET',
    status: 'implemented',
    description: 'List configured system and custom roles (roles:read).',
  },
  {
    path: API_PATHS.ROLES,
    method: 'POST',
    status: 'implemented',
    description: 'Create a custom RBAC role (roles:create).',
  },
  {
    path: `${API_PATHS.ROLES}/:id`,
    method: 'PATCH',
    status: 'implemented',
    description: 'Update custom role metadata or status (roles:update).',
  },
  {
    path: `${API_PATHS.ROLES}/:id`,
    method: 'DELETE',
    status: 'implemented',
    description: 'Delete a non-system custom role (roles:delete).',
  },
  {
    path: `${API_PATHS.ROLES}/:id/permissions`,
    method: 'PUT',
    status: 'implemented',
    description: 'Replace assigned permissions on a role (permissions:manage).',
  },
  {
    path: API_PATHS.PERMISSIONS,
    method: 'GET',
    status: 'implemented',
    description: 'List canonical granular permissions catalog (permissions:read).',
  },
  {
    path: API_PATHS.ADMIN_DASHBOARD,
    method: 'GET',
    status: 'implemented',
    description: 'Administrative overview metrics & system health (ADMIN / SUPER_ADMIN).',
  },
  {
    path: API_PATHS.ADMIN_USERS_STATS,
    method: 'GET',
    status: 'implemented',
    description: 'User status, email verification, and role count statistics (ADMIN / SUPER_ADMIN).',
  },
  {
    path: API_PATHS.ADMIN_ROLES_STATS,
    method: 'GET',
    status: 'implemented',
    description: 'Role distribution and permission count statistics (ADMIN / SUPER_ADMIN).',
  },
  {
    path: API_PATHS.AUDIT_LOGS,
    method: 'GET',
    status: 'implemented',
    description: 'Read-only paginated audit trail with date, status, resource, and action filters (audit-logs:read).',
  },
  {
    path: API_PATHS.CURRENT_USER_SESSIONS_PLACEHOLDER,
    method: 'GET',
    status: 'pending-backend',
    description: 'Backend user active-session ledger is not yet implemented across stateless backend APIs.',
  },
  {
    path: API_PATHS.ADMIN_SESSIONS_PLACEHOLDER,
    method: 'GET',
    status: 'pending-backend',
    description: 'Backend fleet-wide session inspection/revocation is not yet implemented across stateless backend APIs.',
  },
];

export function resolveApiBaseUrl(override?: string): string {
  const base = (override ?? appConfig.api.baseUrl).trim();
  return base.replace(/\/+$/, '');
}
