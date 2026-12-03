import { apiClient } from '@/services/api/api-client';
import { isBackendApiError } from '@/services/api/api-error';
import { AUTH0_ROLES_CLAIM_NAMESPACE } from '@/features/authorization/constants/roles.constants';
import type {
  AuthorizationSnapshot,
  AuthorizationSource,
  DecodedAccessTokenClaims,
} from '@/features/authorization/types/authorization.types';
import {
  inspectAccessTokenClaims,
  normalizePermissionName,
  normalizeRoleName,
} from '@/features/authorization/utils/authorization.utils';

/**
 * Hydrates the user's effective authorization context from authoritative backend APIs
 * (`GET /api/v1/users/me` and `GET /api/v1/auth/me`) plus non-authoritative Auth0
 * access token claim inspection for diagnostics.
 *
 * Security & Contract Fidelity:
 * - Handles NestJS (`{ user }`) and Express/Fastify/Hono (`{ sub, roles, permissions, user }`) shapes.
 * - Never invents fallback roles or grants permissions when backend verification fails.
 * - Surfaces backend 401/403/network errors clearly so guards do not silently unlock restricted UI.
 */
export async function resolveAuthorizationSnapshot(options: {
  getAccessToken: () => Promise<string>;
  signal?: AbortSignal;
}): Promise<AuthorizationSnapshot> {
  const { getAccessToken, signal } = options;

  let tokenClaims: DecodedAccessTokenClaims | null = null;
  const sources: AuthorizationSource[] = [];
  const notes: string[] = [];

  try {
    const token = await getAccessToken();
    tokenClaims = inspectAccessTokenClaims(token, AUTH0_ROLES_CLAIM_NAMESPACE);
    if (tokenClaims) {
      sources.push('access-token-claims');
    } else {
      notes.push(
        'Access token is opaque or lacks JWT payload segments. Verify PUBLIC_AUTH0_AUDIENCE matches your Auth0 API identifier.',
      );
    }
  } catch {
    // Let backend requests surface exact token acquisition error via ApiAuthInterceptor
  }

  const [currentUserResult, authMeResult] = await Promise.allSettled([
    apiClient.getCurrentUser(signal),
    apiClient.getAuthMe(signal),
  ]);

  const roleSet = new Set<string>();
  const permissionSet = new Set<string>();
  const scopeSet = new Set<string>();

  if (tokenClaims) {
    tokenClaims.customRoles.forEach((role) => roleSet.add(normalizeRoleName(role)));
    tokenClaims.permissions.forEach((permission) =>
      permissionSet.add(normalizePermissionName(permission)),
    );
    if (tokenClaims.scope) {
      tokenClaims.scope
        .split(/\s+/)
        .filter(Boolean)
        .forEach((scope) => scopeSet.add(scope));
    }
  }

  let backendUser = null;
  let resolvedUserId: string | null = null;
  let resolvedEmail: string | null = null;

  if (currentUserResult.status === 'fulfilled') {
    backendUser = currentUserResult.value.data;
    resolvedUserId = backendUser.id;
    resolvedEmail = backendUser.email;
    sources.push('backend-user');

    backendUser.roles?.forEach((role) => roleSet.add(normalizeRoleName(role)));
    backendUser.permissions?.forEach((permission) =>
      permissionSet.add(normalizePermissionName(permission)),
    );
  }

  if (authMeResult.status === 'fulfilled') {
    const authMe = authMeResult.value.data;
    sources.push('backend-auth-me');

    resolvedUserId = resolvedUserId ?? authMe.user?.id ?? null;
    resolvedEmail = resolvedEmail ?? authMe.user?.email ?? null;

    authMe.roles?.forEach((role) => roleSet.add(normalizeRoleName(role)));
    authMe.permissions?.forEach((permission) =>
      permissionSet.add(normalizePermissionName(permission)),
    );
    authMe.scopes?.forEach((scope) => scopeSet.add(scope));

    // Support NestJS-style { user: AuthenticatedUser } response payload
    authMe.user?.roles?.forEach((role) => roleSet.add(normalizeRoleName(role)));
    authMe.user?.permissions?.forEach((permission) =>
      permissionSet.add(normalizePermissionName(permission)),
    );
  }

  // If BOTH authoritative backend endpoints failed, propagate the error honestly
  // rather than trusting client token claims alone for authorization gates.
  if (currentUserResult.status === 'rejected' && authMeResult.status === 'rejected') {
    const primaryError = currentUserResult.reason;
    if (isBackendApiError(primaryError)) {
      throw primaryError;
    }
    throw primaryError instanceof Error
      ? primaryError
      : new Error('Unable to resolve backend authorization state.');
  }

  if (currentUserResult.status === 'rejected' || authMeResult.status === 'rejected') {
    notes.push(
      'One backend authorization endpoint returned an error; displaying claims from the remaining available endpoint.',
    );
  }

  return {
    userId: resolvedUserId,
    email: resolvedEmail,
    roles: Array.from(roleSet).sort(),
    permissions: Array.from(permissionSet).sort(),
    scopes: Array.from(scopeSet).sort(),
    backendUser,
    tokenClaims,
    sources,
    lastSyncedAt: new Date().toISOString(),
    notes,
  };
}
