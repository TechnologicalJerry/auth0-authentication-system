import { PERMISSIONS, type PermissionName } from '@/lib/constants/permissions';

export { PERMISSIONS, type PermissionName };

/**
 * Wildcard permission granted exclusively to SUPER_ADMIN in backend authorization guards.
 */
export const WILDCARD_PERMISSION = '*' as const;

export type PermissionCategory = 'Users' | 'Roles' | 'Permissions' | 'Dashboard' | 'Audit';

export interface PermissionMetadata {
  name: PermissionName;
  resource: string;
  action: string;
  category: PermissionCategory;
  description: string;
  isPrivileged: boolean;
}

/**
 * Canonical 13 granular permissions aligned with backend RBAC contracts.
 */
export const PERMISSION_METADATA: Record<PermissionName, PermissionMetadata> = {
  [PERMISSIONS.USERS_READ]: {
    name: PERMISSIONS.USERS_READ,
    resource: 'users',
    action: 'read',
    category: 'Users',
    description: 'View user profiles and the administrative user directory.',
    isPrivileged: true,
  },
  [PERMISSIONS.USERS_CREATE]: {
    name: PERMISSIONS.USERS_CREATE,
    resource: 'users',
    action: 'create',
    category: 'Users',
    description: 'Provision or invite new user accounts.',
    isPrivileged: true,
  },
  [PERMISSIONS.USERS_UPDATE]: {
    name: PERMISSIONS.USERS_UPDATE,
    resource: 'users',
    action: 'update',
    category: 'Users',
    description: 'Modify user attributes and account status.',
    isPrivileged: true,
  },
  [PERMISSIONS.USERS_DELETE]: {
    name: PERMISSIONS.USERS_DELETE,
    resource: 'users',
    action: 'delete',
    category: 'Users',
    description: 'Deactivate or permanently remove user accounts.',
    isPrivileged: true,
  },
  [PERMISSIONS.ROLES_READ]: {
    name: PERMISSIONS.ROLES_READ,
    resource: 'roles',
    action: 'read',
    category: 'Roles',
    description: 'View configured system and custom roles.',
    isPrivileged: true,
  },
  [PERMISSIONS.ROLES_CREATE]: {
    name: PERMISSIONS.ROLES_CREATE,
    resource: 'roles',
    action: 'create',
    category: 'Roles',
    description: 'Create new RBAC roles.',
    isPrivileged: true,
  },
  [PERMISSIONS.ROLES_UPDATE]: {
    name: PERMISSIONS.ROLES_UPDATE,
    resource: 'roles',
    action: 'update',
    category: 'Roles',
    description: 'Edit existing role metadata and descriptions.',
    isPrivileged: true,
  },
  [PERMISSIONS.ROLES_DELETE]: {
    name: PERMISSIONS.ROLES_DELETE,
    resource: 'roles',
    action: 'delete',
    category: 'Roles',
    description: 'Delete non-system roles.',
    isPrivileged: true,
  },
  [PERMISSIONS.ROLES_ASSIGN]: {
    name: PERMISSIONS.ROLES_ASSIGN,
    resource: 'roles',
    action: 'assign',
    category: 'Roles',
    description: 'Assign or revoke roles on user accounts.',
    isPrivileged: true,
  },
  [PERMISSIONS.PERMISSIONS_READ]: {
    name: PERMISSIONS.PERMISSIONS_READ,
    resource: 'permissions',
    action: 'read',
    category: 'Permissions',
    description: 'Inspect granular system permissions catalog.',
    isPrivileged: true,
  },
  [PERMISSIONS.PERMISSIONS_MANAGE]: {
    name: PERMISSIONS.PERMISSIONS_MANAGE,
    resource: 'permissions',
    action: 'manage',
    category: 'Permissions',
    description: 'Bind and unbind permissions on RBAC roles.',
    isPrivileged: true,
  },
  [PERMISSIONS.DASHBOARD_READ]: {
    name: PERMISSIONS.DASHBOARD_READ,
    resource: 'dashboard',
    action: 'read',
    category: 'Dashboard',
    description: 'View administrative telemetry and dashboard metrics.',
    isPrivileged: true,
  },
  [PERMISSIONS.AUDIT_LOGS_READ]: {
    name: PERMISSIONS.AUDIT_LOGS_READ,
    resource: 'audit-logs',
    action: 'read',
    category: 'Audit',
    description: 'Inspect authentication and RBAC audit trails.',
    isPrivileged: true,
  },
};

export const CANONICAL_PERMISSION_LIST: readonly PermissionMetadata[] =
  Object.values(PERMISSION_METADATA);
