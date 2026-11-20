import { createMiddleware } from 'hono/factory';
import { AppError } from '../common/utils/app-error.util.js';
import { HTTP_STATUS } from '../common/constants/http-status.constants.js';
import { ErrorCode } from '../common/enums/error-code.enum.js';
import { SYSTEM_ROLES, type SystemRole } from '../common/constants/roles.constants.js';
import type { CurrentUserContext } from '../modules/users/users.types.js';

export interface AuthorizeRoleVariables {
  currentUser?: CurrentUserContext;
}

/**
 * Hono middleware to restrict route access to users holding at least one of the specified roles.
 * Fails closed (deny by default).
 *
 * SUPER_ADMIN has global administrative access across all role-guarded endpoints.
 */
export function authorizeRole(...allowedRoles: (SystemRole | string)[]) {
  return createMiddleware<{
    Variables: AuthorizeRoleVariables;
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

    // SUPER_ADMIN has root authority across all roles
    if (userRoles.includes(SYSTEM_ROLES.SUPER_ADMIN)) {
      return next();
    }

    const hasAllowedRole = allowedRoles.some((role) => userRoles.includes(role));

    if (!hasAllowedRole) {
      throw new AppError(
        'You do not have the required role to access this resource',
        HTTP_STATUS.FORBIDDEN,
        ErrorCode.INSUFFICIENT_ROLE,
      );
    }

    await next();
  });
}
