import {
  ADMIN_SECTION_ROLES,
  AUTH0_ROLES_CLAIM_NAMESPACE,
  SYSTEM_ROLES,
} from '@/features/authorization/constants/roles.constants';
import { WILDCARD_PERMISSION } from '@/features/authorization/constants/permissions.constants';
import type {
  AccessEvaluationResult,
  DecodedAccessTokenClaims,
  RouteAccessConfig,
} from '@/features/authorization/types/authorization.types';

export function normalizeRoleName(role: string): string {
  return role.trim().toUpperCase();
}

export function normalizePermissionName(permission: string): string {
  const trimmed = permission.trim();
  return trimmed === WILDCARD_PERMISSION ? WILDCARD_PERMISSION : trimmed.toLowerCase();
}

export function isSuperAdminRoleSet(roles: readonly string[] | null | undefined): boolean {
  if (!roles || roles.length === 0) return false;
  return roles.some((role) => normalizeRoleName(role) === SYSTEM_ROLES.SUPER_ADMIN);
}

export function isAdminRoleSet(roles: readonly string[] | null | undefined): boolean {
  if (!roles || roles.length === 0) return false;
  const adminNormalized = new Set(ADMIN_SECTION_ROLES.map(normalizeRoleName));
  return roles.some((role) => adminNormalized.has(normalizeRoleName(role)));
}

export function hasRole(
  roles: readonly string[] | null | undefined,
  requiredRole: string,
  allowSuperAdminOverride = true,
): boolean {
  if (!roles || roles.length === 0) return false;
  if (allowSuperAdminOverride && isSuperAdminRoleSet(roles)) return true;

  const target = normalizeRoleName(requiredRole);
  if (!target) return false;
  return roles.some((role) => normalizeRoleName(role) === target);
}

export function hasAnyRole(
  roles: readonly string[] | null | undefined,
  requiredRoles: readonly string[],
  allowSuperAdminOverride = true,
): boolean {
  if (requiredRoles.length === 0) return true;
  if (!roles || roles.length === 0) return false;
  if (allowSuperAdminOverride && isSuperAdminRoleSet(roles)) return true;

  return requiredRoles.some((required) => hasRole(roles, required, allowSuperAdminOverride));
}

export function hasAllRoles(
  roles: readonly string[] | null | undefined,
  requiredRoles: readonly string[],
  allowSuperAdminOverride = true,
): boolean {
  if (requiredRoles.length === 0) return true;
  if (!roles || roles.length === 0) return false;
  if (allowSuperAdminOverride && isSuperAdminRoleSet(roles)) return true;

  return requiredRoles.every((required) => hasRole(roles, required, allowSuperAdminOverride));
}

export function hasPermission(
  permissions: readonly string[] | null | undefined,
  roles: readonly string[] | null | undefined,
  requiredPermission: string,
  allowSuperAdminOverride = true,
): boolean {
  if (allowSuperAdminOverride && isSuperAdminRoleSet(roles)) {
    return true;
  }

  if (!permissions || permissions.length === 0) return false;
  const normalizedSet = new Set(permissions.map(normalizePermissionName));

  if (normalizedSet.has(WILDCARD_PERMISSION)) {
    return true;
  }

  const target = normalizePermissionName(requiredPermission);
  return Boolean(target) && normalizedSet.has(target);
}

export function hasAnyPermission(
  permissions: readonly string[] | null | undefined,
  roles: readonly string[] | null | undefined,
  requiredPermissions: readonly string[],
  allowSuperAdminOverride = true,
): boolean {
  if (requiredPermissions.length === 0) return true;
  if (allowSuperAdminOverride && isSuperAdminRoleSet(roles)) return true;

  return requiredPermissions.some((permission) =>
    hasPermission(permissions, roles, permission, allowSuperAdminOverride),
  );
}

export function hasAllPermissions(
  permissions: readonly string[] | null | undefined,
  roles: readonly string[] | null | undefined,
  requiredPermissions: readonly string[],
  allowSuperAdminOverride = true,
): boolean {
  if (requiredPermissions.length === 0) return true;
  if (allowSuperAdminOverride && isSuperAdminRoleSet(roles)) return true;

  return requiredPermissions.every((permission) =>
    hasPermission(permissions, roles, permission, allowSuperAdminOverride),
  );
}

export function evaluateAccess(options: {
  isAuthenticated: boolean;
  roles: readonly string[];
  permissions: readonly string[];
  config: RouteAccessConfig;
}): AccessEvaluationResult {
  const { isAuthenticated, roles, permissions, config } = options;
  const {
    requireAuth = true,
    requiredRoles = [],
    requireAllRoles = false,
    requiredPermissions = [],
    requireAllPermissions = false,
    allowSuperAdminOverride = true,
  } = config;

  if (requireAuth && !isAuthenticated) {
    return {
      allowed: false,
      reason: 'unauthenticated',
      missingRoles: [...requiredRoles],
      missingPermissions: [...requiredPermissions],
    };
  }

  if (requiredRoles.length > 0) {
    const roleMatch = requireAllRoles
      ? hasAllRoles(roles, requiredRoles, allowSuperAdminOverride)
      : hasAnyRole(roles, requiredRoles, allowSuperAdminOverride);

    if (!roleMatch) {
      const missingRoles = requiredRoles.filter(
        (role) => !hasRole(roles, role, allowSuperAdminOverride),
      );
      return {
        allowed: false,
        reason: 'missing-role',
        missingRoles,
        missingPermissions: [],
      };
    }
  }

  if (requiredPermissions.length > 0) {
    const permissionMatch = requireAllPermissions
      ? hasAllPermissions(permissions, roles, requiredPermissions, allowSuperAdminOverride)
      : hasAnyPermission(permissions, roles, requiredPermissions, allowSuperAdminOverride);

    if (!permissionMatch) {
      const missingPermissions = requiredPermissions.filter(
        (permission) => !hasPermission(permissions, roles, permission, allowSuperAdminOverride),
      );
      return {
        allowed: false,
        reason: 'missing-permission',
        missingRoles: [],
        missingPermissions,
      };
    }
  }

  return {
    allowed: true,
    reason: 'allowed',
    missingRoles: [],
    missingPermissions: [],
  };
}

/**
 * Inspects standard base64url JWT payload claims on the Auth0 API Access Token
 * strictly for frontend navigation/UX hints and diagnostic inspection.
 *
 * SECURITY BOUNDARY:
 * - Never verify signatures client-side or treat decoded client claims as authoritative security proof.
 * - Authoritative authorization enforcement is ALWAYS performed on the backend APIs and Auth0.
 * - Returns null safely for opaque tokens or malformed payloads.
 */
export function inspectAccessTokenClaims(
  accessToken: string | null | undefined,
  rolesNamespace: string = AUTH0_ROLES_CLAIM_NAMESPACE,
): DecodedAccessTokenClaims | null {
  if (!accessToken || typeof accessToken !== 'string') return null;

  const segments = accessToken.split('.');
  if (segments.length !== 3 || !segments[1]) {
    // Opaque Auth0 token (likely missing AUDIENCE) — return null safely
    return null;
  }

  try {
    const base64 = segments[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const jsonString =
      typeof window !== 'undefined' && typeof window.atob === 'function'
        ? decodeBase64Utf8(padded)
        : Buffer.from(padded, 'base64').toString('utf8');

    const payload = JSON.parse(jsonString) as Record<string, unknown>;
    const rawPermissions = Array.isArray(payload['permissions']) ? payload['permissions'] : [];
    const rawNamespaceRoles = Array.isArray(payload[rolesNamespace])
      ? payload[rolesNamespace]
      : [];

    const permissions = rawPermissions
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .map(normalizePermissionName);

    const customRoles = rawNamespaceRoles
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .map(normalizeRoleName);

    return {
      sub: typeof payload['sub'] === 'string' ? payload['sub'] : undefined,
      iss: typeof payload['iss'] === 'string' ? payload['iss'] : undefined,
      aud:
        typeof payload['aud'] === 'string' || Array.isArray(payload['aud'])
          ? (payload['aud'] as string | string[])
          : undefined,
      exp: typeof payload['exp'] === 'number' ? payload['exp'] : undefined,
      scope: typeof payload['scope'] === 'string' ? payload['scope'] : undefined,
      permissions: Array.from(new Set(permissions)),
      customRoles: Array.from(new Set(customRoles)),
    };
  } catch {
    return null;
  }
}

function decodeBase64Utf8(paddedBase64: string): string {
  const binary = window.atob(paddedBase64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}
