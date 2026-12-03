import type { ApplicationUser } from '@/types/user.types';
export type {
  ApiClientError,
  ApiErrorResponse,
  ApiRequestOptions,
  ApiSuccessResponse,
  HttpMethod,
  PaginatedResponse,
  PaginationMeta,
} from '@/types/api.types';

/**
 * Response payload from GET /api/v1/auth/status
 */
export interface BackendAuthStatusDto {
  configured?: boolean;
  provider?: string;
  domain?: string;
  audience?: string;
  issuer?: string;
  status?: string;
}

/**
 * Unified backend /auth/me shape normalizing slight structural differences
 * across express-server / fastify-server / hono-server and nest-server.
 */
export interface BackendAuthMeDto {
  sub?: string;
  issuer?: string;
  scopes?: string[];
  permissions?: string[];
  roles?: string[];
  user?: Partial<ApplicationUser> & {
    id?: string;
    email?: string;
    displayName?: string | null;
  };
}

/**
 * Role entity returned by GET /api/v1/roles.
 */
export interface BackendRoleDto {
  id: string;
  name: string;
  description?: string | null;
  isSystem?: boolean;
  permissions?: Array<string | { id?: string; name: string; description?: string | null }>;
  userCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Permission entity returned by GET /api/v1/permissions.
 */
export interface BackendPermissionDto {
  id: string;
  name: string;
  resource?: string;
  action?: string;
  description?: string | null;
  category?: string;
  createdAt?: string;
}

/**
 * Summary statistics returned by GET /api/v1/admin/dashboard.
 */
export interface AdminDashboardSummaryDto {
  users?: {
    total?: number;
    active?: number;
    blocked?: number;
    unverified?: number;
  };
  roles?: {
    total?: number;
  };
  permissions?: {
    total?: number;
  };
  auditLogs?: {
    total?: number;
    recentCount?: number;
  };
  recentUsers?: Array<{
    id: string;
    email: string;
    displayName?: string | null;
    isActive?: boolean;
    createdAt?: string;
  }>;
  roleDistribution?: Array<{
    role?: string;
    name?: string;
    count?: number;
    userCount?: number;
  }>;
}

/**
 * Placeholder response type for GET /api/v1/users/me/roles (pending backend route).
 */
export interface CurrentUserRolesPlaceholderDto {
  roles: string[];
}

/**
 * Placeholder response type for GET /api/v1/users/me/permissions (pending backend route).
 */
export interface CurrentUserPermissionsPlaceholderDto {
  permissions: string[];
}
