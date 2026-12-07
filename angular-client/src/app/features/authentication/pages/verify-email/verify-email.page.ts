import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_ROUTES } from '../../../../core/config/routes.constants';
import { AuthStateService } from '../../../../core/services/auth-state.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { AppButtonComponent } from '../../../../shared/components/app-button/app-button.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { AuthenticationFacadeService } from '../../services/authentication-facade.service';

@Component({
  selector: 'app-verify-email-page',
  imports: [RouterLink, AppButtonComponent, StatusBadgeComponent],
  template: `
    <div class="space-y-5 text-center">
      <div class="flex justify-center">
        @if (authState.user()?.emailVerified) {
          <app-status-badge tone="success">Email Verified</app-status-badge>
        } @else {
          <app-status-badge tone="warning">Verification Pending</app-status-badge>
        }
      </div>

      <h2 class="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
        @if (authState.user()?.emailVerified) {
          Your email is verified
        } @else {
          Verify your email address
        }
      </h2>

      @if (authState.user(); as user) {
        <p class="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Account: <span class="font-mono font-medium">{{ user.email }}</span>.
          @if (!user.emailVerified) {
            Check your inbox for the Auth0 verification link, then click Re-check Verification Status below.
          }
        </p>
      } @else {
        <p class="text-sm text-slate-600 dark:text-slate-400">
          Sign in via Auth0 Universal Login to inspect live email verification status and trigger verification actions.
        </p>
      }

      @if (resendStatus(); as notice) {
        <div
          role="status"
          class="rounded-xl border border-amber-200 bg-amber-50 p-3 text-left text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {{ notice }}
        </div>
      }

      <div class="flex flex-col gap-2.5 pt-2">
        @if (authState.isAuthenticated()) {
          <app-button
            variant="primary"
            [fullWidth]="true"
            [loading]="rechecking()"
            (clicked)="onRecheck()"
          >
            Re-check Verification Status
          </app-button>

          @if (!authState.user()?.emailVerified) {
            <app-button
              variant="outline"
              [fullWidth]="true"
              [loading]="resending()"
              (clicked)="onResend()"
            >
              Resend Verification Email (Backend API)
            </app-button>
          }
        } @else {
          <app-button
            variant="primary"
            [fullWidth]="true"
            (clicked)="authFacade.initiateUniversalLogin(routes.AUTH_VERIFY_EMAIL)"
          >
            Sign In to Check Verification
          </app-button>
        }

        <a
          [routerLink]="routes.DASHBOARD"
          class="pt-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
        >
          Go to Dashboard →
        </a>
      </div>
    </div>
  `,
})
export class VerifyEmailPageComponent {
  protected readonly authState = inject(AuthStateService);
  protected readonly authFacade = inject(AuthenticationFacadeService);
  private readonly notifications = inject(NotificationService);
  protected readonly routes = APP_ROUTES;

  protected readonly rechecking = signal(false);
  protected readonly resending = signal(false);
  protected readonly resendStatus = signal<string | null>(null);

  protected onRecheck(): void {
    this.rechecking.set(true);
    this.authFacade.refreshVerificationStatus().subscribe({
      next: () => {
        this.rechecking.set(false);
        this.notifications.success('Claims Refreshed', 'Checked latest email_verified claim from Auth0.');
      },
      error: () => {
        this.rechecking.set(false);
      },
    });
  }

  protected onResend(): void {
    this.resending.set(true);
    this.resendStatus.set(null);

    this.authFacade.resendEmailVerification().subscribe({
      next: (res) => {
        this.resending.set(false);
        const msg = res.data?.message || 'Verification email requested through backend API.';
        this.resendStatus.set(msg);
        this.notifications.success('Verification Email Sent', msg);
      },
      error: (err: unknown) => {
        this.resending.set(false);
        const message =
          err && typeof err === 'object' && 'statusCode' in err && (err as { statusCode?: number }).statusCode === 404
            ? 'Backend POST /api/v1/auth/verify-email/resend endpoint is not implemented on the connected API server. Auth0 Dashboard triggers initial verification emails upon signup.'
            : err && typeof err === 'object' && 'message' in err
              ? String((err as { message?: unknown }).message)
              : 'Unable to request verification email resend.';
        this.resendStatus.set(message);
      },
    });
  }
}
