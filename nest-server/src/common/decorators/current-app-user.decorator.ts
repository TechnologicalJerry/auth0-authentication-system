import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { CurrentUserContext } from '../../modules/users/users.types.js';

/**
 * Parameter decorator to extract the synchronized application user context (with local roles and permissions).
 */
export const CurrentAppUser = createParamDecorator(
  (data: keyof CurrentUserContext | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.currentUser as CurrentUserContext | undefined;
    return data ? user?.[data] : user;
  },
);
