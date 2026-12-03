import { publicEnv } from '@/lib/config/env';
import {
  SYSTEM_ROLE_LABELS,
  SYSTEM_ROLES,
  type SystemRoleName,
} from '@/lib/constants/roles';

export { SYSTEM_ROLES, SYSTEM_ROLE_LABELS, type SystemRoleName };

/**
 * Custom JWT claim namespace configured in Auth0 Actions/Rules and backend verifiers.
 */
export const AUTH0_ROLES_CLAIM_NAMESPACE = publicEnv.PUBLIC_AUTH0_ROLES_NAMESPACE;

export interface RoleMetadata {
  name: SystemRoleName;
  label: string;
  description: string;
  tierLabel: string;
  bypassesPermissionChecks: boolean;
}

/**
 * Canonical role definitions aligned 1:1 with the 5 backend RBAC roles
 * defined in express-server, nest-server, fastify-server, and hono-server.
 */
export const ROLE_METADATA: Record<SystemRoleName, RoleMetadata> = {
  [SYSTEM_ROLES.SUPER_ADMIN]: {
    name: SYSTEM_ROLES.SUPER_ADMIN,
    label: SYSTEM_ROLE_LABELS.SUPER_ADMIN,
    description: 'Platform-wide authority with wildcard permission override and full RBAC governance.',
    tierLabel: 'Unrestricted System',
    bypassesPermissionChecks: true,
  },
  [SYSTEM_ROLES.ADMIN]: {
    name: SYSTEM_ROLES.ADMIN,
    label: SYSTEM_ROLE_LABELS.ADMIN,
    description: 'Administrative operator with user directory, role assignment, and dashboard access.',
    tierLabel: 'Administrative',
    bypassesPermissionChecks: false,
  },
  [SYSTEM_ROLES.MANAGER]: {
    name: SYSTEM_ROLES.MANAGER,
    label: SYSTEM_ROLE_LABELS.MANAGER,
    description: 'Team/operational manager with read access across users, roles, and workspace analytics.',
    tierLabel: 'Operational Lead',
    bypassesPermissionChecks: false,
  },
  [SYSTEM_ROLES.USER]: {
    name: SYSTEM_ROLES.USER,
    label: SYSTEM_ROLE_LABELS.USER,
    description: 'Standard authenticated member with self-service profile, MFA, passkeys, and dashboard access.',
    tierLabel: 'Standard Member',
    bypassesPermissionChecks: false,
  },
  [SYSTEM_ROLES.VIEWER]: {
    name: SYSTEM_ROLES.VIEWER,
    label: SYSTEM_ROLE_LABELS.VIEWER,
    description: 'Read-only authenticated participant restricted to personal account inspection.',
    tierLabel: 'Read-Only',
    bypassesPermissionChecks: false,
  },
};

export const CANONICAL_ROLE_LIST: readonly RoleMetadata[] = [
  ROLE_METADATA[SYSTEM_ROLES.SUPER_ADMIN],
  ROLE_METADATA[SYSTEM_ROLES.ADMIN],
  ROLE_METADATA[SYSTEM_ROLES.MANAGER],
  ROLE_METADATA[SYSTEM_ROLES.USER],
  ROLE_METADATA[SYSTEM_ROLES.VIEWER],
];

/**
 * Roles permitted to enter the /admin foundation section alongside granular permissions.
 */
export const ADMIN_SECTION_ROLES: readonly SystemRoleName[] = [
  SYSTEM_ROLES.SUPER_ADMIN,
  SYSTEM_ROLES.ADMIN,
];
