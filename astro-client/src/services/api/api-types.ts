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

export interface BackendAuthStatusDto {
  configured?: boolean;
  provider?: string;
  domain?: string;
  audience?: string;
  issuer?: string;
  status?: string;
}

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

export interface BackendPermissionDto {
  id: string;
  name: string;
  resource?: string;
  action?: string;
  description?: string | null;
  category?: string;
  createdAt?: string;
}

export interface BackendRoleDto {
  id: string;
  name: string;
  description?: string | null;
  isSystem?: boolean;
  isActive?: boolean;
  permissions?: Array<string | BackendPermissionDto>;
  userCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Matches actual nest-server / express-server / fastify-server / hono-server GET /admin/dashboard shape,
 * while tolerating optional legacy shapes cleanly.
 */
export interface AdminDashboardSummaryDto {
  overview?: {
    totalUsers: number;
    activeUsers: number;
    blockedUsers: number;
    totalRoles: number;
    totalPermissions: number;
  };
  usersRecent?: number;
  systemHealth?: {
    status: string;
    uptime?: number;
    timestamp?: string;
  };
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
}

/**
 * Response payload from GET /api/v1/admin/users/statistics.
 */
export interface AdminUserStatisticsDto {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  blockedUsers: number;
  verifiedEmailUsers: number;
  unverifiedEmailUsers: number;
  recentRegistrations30Days: number;
  usersByRole: Array<{
    roleName: string;
    count: number;
  }>;
}

/**
 * Response payload from GET /api/v1/admin/roles/statistics.
 */
export interface AdminRoleStatisticsDto {
  totalRoles: number;
  activeRoles: number;
  systemRoles: number;
  customRoles: number;
  roleDistribution: Array<{
    roleId: string;
    roleName: string;
    isSystem: boolean;
    userCount: number;
    permissionCount: number;
  }>;
}

export interface AdminUserQuery {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: 'true' | 'false';
  isBlocked?: 'true' | 'false';
  role?: string;
}

export interface AdminUpdateUserRequest {
  firstName?: string;
  lastName?: string;
  displayName?: string;
  profilePicture?: string;
  isActive?: boolean;
  isBlocked?: boolean;
}

export interface AdminUpdateUserStatusRequest {
  isActive?: boolean;
  isBlocked?: boolean;
}

export interface CreateRoleRequest {
  name: string;
  description?: string;
  permissionIds?: string[];
}

export interface UpdateRoleRequest {
  name?: string;
  description?: string;
  isActive?: boolean;
}

export interface UpdateRolePermissionsRequest {
  permissionIds: string[];
}

export interface AuditLogActorDto {
  id: string;
  email: string;
  displayName: string | null;
}

export interface AuditLogDto {
  id: string;
  actorUserId: string | null;
  actor?: AuditLogActorDto | null;
  action: string;
  resource: string;
  resourceId: string | null;
  status: string;
  ipAddress: string | null;
  userAgent: string | null;
  correlationId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface AuditLogQuery {
  page?: number;
  limit?: number;
  actorUserId?: string;
  action?: string;
  resource?: string;
  resourceId?: string;
  status?: 'SUCCESS' | 'FAILURE';
  correlationId?: string;
  startDate?: string;
  endDate?: string;
}

/**
 * Typed session contract for pending backend session tracking.
 * Never exposes refresh tokens or signing secrets.
 */
export interface ApplicationSessionDto {
  id: string;
  userId: string;
  userEmail?: string;
  userDisplayName?: string | null;
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
  device?: string | null;
  browser?: string | null;
  os?: string | null;
  ipAddress?: string | null;
  createdAt: string;
  lastActivityAt: string;
  expiresAt: string;
  isCurrentSession?: boolean;
}

export interface CurrentUserRolesPlaceholderDto {
  roles: string[];
}

export interface CurrentUserPermissionsPlaceholderDto {
  permissions: string[];
}
