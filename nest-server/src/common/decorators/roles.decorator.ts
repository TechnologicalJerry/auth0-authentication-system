import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

/**
 * Decorator to assign required roles to endpoints or controllers.
 */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
