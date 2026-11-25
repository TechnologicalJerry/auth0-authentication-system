import {
  Injectable,
  CanActivate,
  ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { Auth0Service } from '../../integrations/auth0/auth0.service.js';
import { UsersService } from '../../modules/users/users.service.js';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';
import { AppError } from '../utils/app-error.util.js';
import { HTTP_STATUS } from '../constants/http-status.constants.js';
import { ErrorCode } from '../enums/error-code.enum.js';
import { BEARER_PREFIX, AUTHORIZATION_HEADER } from '../../integrations/auth0/auth0.constants.js';
import type { AuthenticatedUser } from '../../integrations/auth0/auth0.types.js';
import type { CurrentUserContext } from '../../modules/users/users.types.js';

declare global {
  namespace Express {
    interface Request {
      auth?: AuthenticatedUser;
      currentUser?: CurrentUserContext;
    }
  }
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly auth0Service: Auth0Service,
    private readonly usersService: UsersService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractToken(request);

    if (!token) {
      throw new AppError(
        'Authentication required: missing Bearer token',
        HTTP_STATUS.UNAUTHORIZED,
        ErrorCode.AUTHENTICATION_REQUIRED,
      );
    }

    const { user } = await this.auth0Service.verifyToken(token);
    request.auth = user;

    // JIT synchronization and context resolution
    const currentUser = await this.usersService.syncAuth0User(user);
    request.currentUser = currentUser;

    return true;
  }

  private extractToken(request: Request): string | null {
    const header = request.headers[AUTHORIZATION_HEADER];
    if (!header || typeof header !== 'string') {
      return null;
    }

    if (!header.startsWith(BEARER_PREFIX)) {
      throw new AppError(
        'Authorization header must use the Bearer scheme',
        HTTP_STATUS.UNAUTHORIZED,
        ErrorCode.INVALID_TOKEN_FORMAT,
      );
    }

    const token = header.slice(BEARER_PREFIX.length).trim();
    if (!token) {
      throw new AppError(
        'Bearer token is empty',
        HTTP_STATUS.UNAUTHORIZED,
        ErrorCode.INVALID_TOKEN_FORMAT,
      );
    }

    return token;
  }
}
