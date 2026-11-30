import type { ApiSuccessResponse } from '../../types/api.types';
import type { AuthenticatedIdentity } from '../../types/auth.types';
import type { ApplicationUser, UpdateUserProfilePayload } from '../../types/user.types';

/**
 * Response contract for GET /api/v1/auth/me.
 * Aligned with backend AuthController & AuthService documentation.
 */
export interface GetAuthMeData {
  user: AuthenticatedIdentity;
  context?: {
    id: string;
    auth0UserId: string;
    email: string;
    isActive: boolean;
    isBlocked: boolean;
    roles: string[];
    permissions: string[];
  };
}

export type GetAuthMeResponse = ApiSuccessResponse<GetAuthMeData>;

/**
 * Placeholder response contract for GET /api/v1/auth/permissions.
 *
 * MISSING BACKEND CONTRACT NOTICE:
 * Current backend implementations (`express-server`, `nest-server`, `fastify-server`, `hono-server`)
 * do not yet expose a dedicated `GET /api/v1/auth/permissions` endpoint. Instead, they return
 * caller roles and permissions inside `GET /api/v1/users/me` and `GET /api/v1/auth/me`, and
 * expose the permission catalog at `GET /api/v1/permissions`.
 * This typed placeholder assumes the backend will return the caller's resolved roles and permissions.
 */
export interface GetAuthPermissionsPlaceholderData {
  roles: string[];
  permissions: string[];
  source: 'placeholder-contract';
}

export type GetAuthPermissionsResponse = ApiSuccessResponse<GetAuthPermissionsPlaceholderData>;

/**
 * Response contract for GET /api/v1/users/me.
 */
export type GetCurrentUserResponse = ApiSuccessResponse<ApplicationUser>;

/**
 * Request & response contract for PATCH /api/v1/users/me.
 */
export type UpdateCurrentUserRequest = UpdateUserProfilePayload;
export type UpdateCurrentUserResponse = ApiSuccessResponse<ApplicationUser>;
