import { Injectable, inject } from '@angular/core';
import type { OAuthProviderType } from '../../../core/models/auth.model';
import { NotificationService } from '../../../core/services/notification.service';
import { PlatformService } from '../../../core/services/platform.service';
import type {
  AuthFlowContract,
  ForgotPasswordPayload,
  LoginPayload,
  RegisterPayload,
  ResetPasswordPayload,
} from '../models/auth-forms.model';

/**
 * Clean authentication service boundary (Phase 1 Foundation).
 *
 * Phase 2 replaces placeholder notifications with full Auth0 Universal Login (PKCE),
 * callback handling, token lifecycle, and backend user provisioning.
 */
@Injectable({ providedIn: 'root' })
export class AuthenticationFacadeService implements AuthFlowContract {
  private readonly notifications = inject(NotificationService);
  private readonly platform = inject(PlatformService);

  public readonly supportsPasskeys = this.platform.supportsWebAuthn();

  public initiateUniversalLogin(returnUrl?: string): void {
    this.notifications.info(
      'Auth0 Universal Login (Phase 2)',
      returnUrl
        ? `Universal Login boundary ready. Target redirect: ${returnUrl}.`
        : 'Auth0 OAuth 2.0 Authorization Code + PKCE flow will be wired in Phase 2.',
    );
  }

  public submitLoginFoundation(payload: LoginPayload): void {
    this.notifications.info(
      'Login Form Validated (Phase 1)',
      `Login request prepared for ${payload.email}. Full Auth0 integration arrives in Phase 2.`,
    );
  }

  public submitRegistrationFoundation(payload: RegisterPayload): void {
    this.notifications.info(
      'Registration Form Validated (Phase 1)',
      `Registration boundary prepared for ${payload.email}.`,
    );
  }

  public requestPasswordResetFoundation(payload: ForgotPasswordPayload): void {
    this.notifications.info(
      'Password Recovery Boundary (Phase 1)',
      `Recovery contract prepared for ${payload.email}.`,
    );
  }

  public submitPasswordResetFoundation(_payload: ResetPasswordPayload): void {
    this.notifications.info(
      'Password Reset Boundary (Phase 1)',
      'Password update contract will connect to Auth0 / backend recovery flow in Phase 2.',
    );
  }

  public resendEmailVerificationFoundation(): void {
    this.notifications.info(
      'Verification Resend Boundary (Phase 1)',
      'Email verification dispatch contract will connect cleanly in Phase 2/3.',
    );
  }

  public initiateOAuthFoundation(provider: OAuthProviderType): void {
    this.notifications.info(
      `OAuth Provider Boundary (${provider.toUpperCase()})`,
      `Federated login via ${provider} will delegate through Auth0 Universal Login in Phase 2/3.`,
    );
  }

  public initiatePasskeyFoundation(): void {
    if (!this.platform.supportsWebAuthn()) {
      this.notifications.warning(
        'WebAuthn Unsupported',
        'Current runtime or SSR context does not expose PublicKeyCredential.',
      );
      return;
    }

    this.notifications.info(
      'Passkey Foundation Ready',
      'WebAuthn / FIDO2 passkey authentication integrates in Phase 3.',
    );
  }
}
