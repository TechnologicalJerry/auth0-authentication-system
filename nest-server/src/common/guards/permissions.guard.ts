import {
  Injectable,
  CanActivate,
  ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator.js';
import { SYSTEM_ROLES } from '../constants/roles.constants.js';
import { AppError } from '../utils/app-error.util.js';
import { HTTP_STATUS } from '../constants/http-status.constants.js';
import { ErrorCode } from '../enums/error-code.enum.js';
import type { CurrentUserContext } from '../../modules/users/users.types.js';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const currentUser = request.currentUser as CurrentUserContext | undefined;

    if (!currentUser) {
      throw new AppError(
        'Authentication required',
        HTTP_STATUS.UNAUTHORIZED,
        ErrorCode.AUTHENTICATION_REQUIRED,
      );
    }

    const userRoles = currentUser.roles || [];
    const userPermissions = currentUser.permissions || [];

    // SUPER_ADMIN unconditionally bypasses permission checks
    if (userRoles.includes(SYSTEM_ROLES.SUPER_ADMIN)) {
      return true;
    }

    // Wildcard permission grants all access
    if (userPermissions.includes('*')) {
      return true;
    }

    const hasAll = requiredPermissions.every((perm) =>
      userPermissions.includes(perm),
    );

    if (!hasAll) {
      throw new AppError(
        `Access denied: missing required permissions [${requiredPermissions.join(', ')}]`,
        HTTP_STATUS.FORBIDDEN,
        ErrorCode.INSUFFICIENT_PERMISSIONS,
      );
    }

    return true;
  }
}
