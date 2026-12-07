import { Injectable, inject } from '@angular/core';
import type { OAuthProviderType } from '../../../core/models/auth.model';
import { AuthStateService } from '../../../core/services/auth-state.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PlatformService } from '../../../core/services/platform.service';

/**
 * Feature facade delegating authentication actions to centralized AuthStateService.
 * Contains zero duplicate auth state; reserves OAuth account linking & Passkeys for Phase 3.
 */
@Injectable({ providedIn: 'root' })
export class AuthenticationFacadeService {
  private readonly authState = inject(AuthStateService);
  private readonly notifications = inject(NotificationService);
  private readonly platform = inject(PlatformService);

  public readonly supportsPasskeys = this.platform.supportsWebAuthn();

  public initiateUniversalLogin(returnUrl?: string, loginHint?: string): void {
    this.authState.loginWithRedirect({ returnUrl, loginHint });
  }

  public initiateUniversalSignup(returnUrl?: string, loginHint?: string): void {
    this.authState.signupWithRedirect({ returnUrl, loginHint });
  }

  public requestPasswordReset(email: string) {
    return this.authState.requestPasswordReset(email);
  }

  public resendEmailVerification() {
    return this.authState.resendVerificationEmail();
  }

  public refreshVerificationStatus() {
    return this.authState.refreshSessionClaims();
  }

  public initiateOAuthRedirect(provider: OAuthProviderType): void {
    const connectionMap: Record<OAuthProviderType, string> = {
      google: 'google-oauth2',
      github: 'github',
      microsoft: 'windowslive',
      apple: 'apple',
    };
    this.authState.loginWithRedirect({ connection: connectionMap[provider] });
  }

  public initiatePasskeyFoundation(): void {
    if (!this.platform.supportsWebAuthn()) {
      this.notifications.warning(
        'WebAuthn Unsupported',
        'Current browser or SSR runtime does not expose PublicKeyCredential.',
      );
      return;
    }

    this.notifications.info(
      'Passkey Support (Phase 3)',
      'In-app WebAuthn / FIDO2 passkey ceremonies will be connected in Phase 3; use Universal Login for now.',
    );
  }
}
