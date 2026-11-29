/**
 * Synchronized ApplicationUser entity resolved from backend JIT provisioning.
 */
export interface ApplicationUser {
  id: string;
  auth0UserId: string;
  email: string;
  emailVerified: boolean;
  firstName: string | null;
  lastName: string | null;
  displayName: string | null;
  profilePicture: string | null;
  isActive: boolean;
  isBlocked: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
  roles?: string[];
  permissions?: string[];
}

/**
 * Request payload for PATCH /api/v1/users/me.
 */
export interface UpdateUserProfilePayload {
  firstName?: string;
  lastName?: string;
  displayName?: string;
  profilePicture?: string | null;
}
