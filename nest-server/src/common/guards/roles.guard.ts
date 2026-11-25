import {
  Injectable,
  CanActivate,
  ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator.js';
import { SYSTEM_ROLES } from '../constants/roles.constants.js';
import { AppError } from '../utils/app-error.util.js';
import { HTTP_STATUS } from '../constants/http-status.constants.js';
import { ErrorCode } from '../enums/error-code.enum.js';
import type { CurrentUserContext } from '../../modules/users/users.types.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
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

    // Root Super Admin bypass
    if (userRoles.includes(SYSTEM_ROLES.SUPER_ADMIN)) {
      return true;
    }

    const hasRole = requiredRoles.some((role) => userRoles.includes(role));

    if (!hasRole) {
      throw new AppError(
        `Access denied: requires one of the following roles: [${requiredRoles.join(', ')}]`,
        HTTP_STATUS.FORBIDDEN,
        ErrorCode.INSUFFICIENT_ROLE,
      );
    }

    return true;
  }
}
