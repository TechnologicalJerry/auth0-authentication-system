import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AuthenticatedUser } from '../../integrations/auth0/auth0.types.js';

/**
 * Parameter decorator to extract the authenticated user (or user property) from the request.
 * Populated by AuthGuard after successful token verification.
 */
export const CurrentUser = createParamDecorator(
  (data: keyof AuthenticatedUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.auth;
    return data ? user?.[data] : user;
  },
);
