import type {
  AuthenticationMethod,
  AuthenticationMethodType,
  EnrollmentChallengeResponse,
  Factor,
} from '@auth0/auth0-react';

export type SupportedMfaFactorType =
  | 'totp'
  | 'push-notification'
  | 'phone'
  | 'email'
  | 'recovery-code'
  | 'webauthn-platform'
  | 'webauthn-roaming';

export type MfaCapabilityStatus =
  | 'loading'
  | 'available'
  | 'unavailable'
  | 'unauthenticated'
  | 'error';

export interface ActiveMfaEnrollment {
  factorType: 'totp' | 'push-notification' | 'phone' | 'email';
  challenge: EnrollmentChallengeResponse;
  qrCodeDataUrl: string | null;
  manualCode: string | null;
}

export interface MfaOverviewState {
  status: MfaCapabilityStatus;
  factors: Factor[];
  methods: AuthenticationMethod[];
  statusMessage: string | null;
}

export const MFA_FACTOR_LABELS: Record<AuthenticationMethodType, string> = {
  totp: 'Authenticator App (TOTP)',
  'push-notification': 'Auth0 Guardian Push',
  phone: 'SMS / Voice OTP',
  email: 'Email One-Time Passcode',
  'webauthn-platform': 'WebAuthn Device Authenticator',
  'webauthn-roaming': 'WebAuthn Security Key',
  'recovery-code': 'Recovery Code',
  passkey: 'Passkey',
  password: 'Password',
};
