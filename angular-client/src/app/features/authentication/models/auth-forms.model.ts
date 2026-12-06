import type { OAuthProviderType } from '../../../core/models/auth.model';

export interface LoginPayload {
  readonly email: string;
  readonly password: string;
  readonly rememberDevice: boolean;
}

export interface RegisterPayload {
  readonly firstName: string;
  readonly lastName: string;
  readonly email: string;
  readonly password: string;
}

export interface ForgotPasswordPayload {
  readonly email: string;
}

export interface ResetPasswordPayload {
  readonly newPassword: string;
  readonly confirmPassword: string;
}

export interface AuthFlowContract {
  initiateUniversalLogin(returnUrl?: string): void;
  submitLoginFoundation(payload: LoginPayload): void;
  submitRegistrationFoundation(payload: RegisterPayload): void;
  requestPasswordResetFoundation(payload: ForgotPasswordPayload): void;
  submitPasswordResetFoundation(payload: ResetPasswordPayload): void;
  resendEmailVerificationFoundation(): void;
  initiateOAuthFoundation(provider: OAuthProviderType): void;
  initiatePasskeyFoundation(): void;
}
