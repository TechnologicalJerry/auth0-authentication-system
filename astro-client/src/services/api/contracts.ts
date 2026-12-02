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

/**
 * MISSING BACKEND CONTRACT (Phase 3): POST /api/v1/auth/verify-email/resend
 * Backend Management API proxy needed to safely trigger Auth0 verification email jobs.
 */
export interface ResendEmailVerificationData {
  dispatched: boolean;
  jobId?: string;
  cooldownSeconds?: number;
}
export type ResendEmailVerificationResponse = ApiSuccessResponse<ResendEmailVerificationData>;

/**
 * MISSING BACKEND CONTRACT (Phase 3): GET /api/v1/account/connections
 */
export interface ConnectedIdentityAccount {
  id: string;
  provider: string;
  connection: string;
  userId: string;
  isSocial: boolean;
  email?: string | null;
  displayName?: string | null;
  connectedAt?: string | null;
}

export type GetConnectedAccountsResponse = ApiSuccessResponse<{
  accounts: ConnectedIdentityAccount[];
}>;

/**
 * MISSING BACKEND CONTRACT (Phase 3): GET & PATCH /api/v1/account/preferences
 */
export interface AccountPreferencesDto {
  theme: 'light' | 'dark' | 'system';
  language: 'en' | 'es' | 'fr' | 'de';
  securityAlertsEmail: boolean;
  loginNotifications: boolean;
  compactLayout: boolean;
  updatedAt?: string;
}

export type GetAccountPreferencesResponse = ApiSuccessResponse<AccountPreferencesDto>;
export type UpdateAccountPreferencesRequest = Partial<Omit<AccountPreferencesDto, 'updatedAt'>>;
export type UpdateAccountPreferencesResponse = ApiSuccessResponse<AccountPreferencesDto>;
