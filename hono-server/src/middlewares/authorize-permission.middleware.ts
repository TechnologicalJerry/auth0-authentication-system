import { createMiddleware } from 'hono/factory';
import { AppError } from '../common/utils/app-error.util.js';
import { HTTP_STATUS } from '../common/constants/http-status.constants.js';
import { ErrorCode } from '../common/enums/error-code.enum.js';
import { SYSTEM_ROLES } from '../common/constants/roles.constants.js';
import type { PermissionName } from '../common/constants/permissions.constants.js';
import type { CurrentUserContext } from '../modules/users/users.types.js';

export interface AuthorizePermissionsOptions {
  permissions: (PermissionName | string)[];
  mode?: 'AND' | 'OR';
}

export interface AuthorizePermissionVariables {
  currentUser?: CurrentUserContext;
}

/**
 * Hono middleware to restrict route access by fine-grained resource-action permission.
 * Single or multiple permissions with AND / OR evaluation mode.
 * Fails closed (deny by default).
 */
export function authorizePermissions(options: AuthorizePermissionsOptions) {
  const { permissions, mode = 'AND' } = options;

  return createMiddleware<{
    Variables: AuthorizePermissionVariables;
  }>(async (c, next) => {
    const user = c.get('currentUser');

    if (!user) {
      throw new AppError(
        'Authentication required',
        HTTP_STATUS.UNAUTHORIZED,
        ErrorCode.AUTHENTICATION_REQUIRED,
      );
    }

    const userRoles = user.roles;

    // SUPER_ADMIN has full administrative authority
    if (userRoles.includes(SYSTEM_ROLES.SUPER_ADMIN)) {
      return next();
    }

    const userPermissions = user.permissions;

    // Wildcard permission check
    if (userPermissions.includes('*')) {
      return next();
    }

    const hasPermission =
      mode === 'AND'
        ? permissions.every((perm) => userPermissions.includes(perm))
        : permissions.some((perm) => userPermissions.includes(perm));

    if (!hasPermission) {
      throw new AppError(
        'You do not have permission to perform this action',
        HTTP_STATUS.FORBIDDEN,
        ErrorCode.INSUFFICIENT_PERMISSIONS,
      );
    }

    await next();
  });
}

/**
 * Convenience helper to authorize a single required permission.
 */
export function authorizePermission(permission: PermissionName | string) {
  return authorizePermissions({ permissions: [permission], mode: 'AND' });
}
