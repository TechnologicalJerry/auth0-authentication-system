export type AuthStateStatus =
  | 'initializing'
  | 'unauthenticated'
  | 'authenticating'
  | 'authenticated'
  | 'error';

export type OAuthProviderType = 'google' | 'github' | 'microsoft' | 'apple';

export type MfaFactorType = 'totp' | 'push' | 'sms' | 'email' | 'webauthn';

export interface AuthUserProfile {
  readonly id: string;
  readonly auth0UserId: string;
  readonly email: string;
  readonly emailVerified: boolean;
  readonly firstName: string | null;
  readonly lastName: string | null;
  readonly displayName: string | null;
  readonly profilePicture: string | null;
  readonly roles: readonly string[];
  readonly permissions: readonly string[];
  readonly isActive: boolean;
  readonly isBlocked: boolean;
  readonly lastLoginAt: string | null;
}

export interface AuthChallengeContext {
  readonly email: string | null;
  readonly mfaRequired: boolean;
  readonly emailVerificationRequired: boolean;
  readonly supportedFactors: readonly MfaFactorType[];
}

export interface PasskeyCapabilitySummary {
  readonly browserSupported: boolean;
  readonly platformAuthenticatorAvailable: boolean;
}
