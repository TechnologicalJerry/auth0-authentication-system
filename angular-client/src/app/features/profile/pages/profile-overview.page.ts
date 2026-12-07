import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { APP_ROUTES } from '../../../core/config/routes.constants';
import { AuthStateService } from '../../../core/services/auth-state.service';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { StateFeedbackComponent } from '../../../shared/components/state-feedback/state-feedback.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-profile-overview-page',
  imports: [
    RouterLink,
    AppButtonComponent,
    LoadingSpinnerComponent,
    StateFeedbackComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="space-y-6">
      <div
        class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div>
          <app-status-badge tone="primary">OIDC &amp; Backend Profile</app-status-badge>
          <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            User Identity Profile
          </h1>
          <p class="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Auth0 OIDC claims paired with authenticated backend synchronization (<code class="font-mono text-xs">GET /api/v1/users/me</code>).
          </p>
        </div>

        @if (authState.isAuthenticated()) {
          <app-button
            variant="outline"
            size="sm"
            [loading]="authState.backendSyncing()"
            (clicked)="authState.syncBackendProfile()"
          >
            Refresh Backend Profile
          </app-button>
        }
      </div>

      @if (authState.isLoading()) {
        <div
          class="flex justify-center rounded-2xl border border-slate-200 bg-white p-10 dark:border-slate-800 dark:bg-slate-900"
        >
          <app-loading-spinner size="md" label="Loading user profile..." />
        </div>
      } @else if (authState.user(); as user) {
        <div
          class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <dl class="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt class="text-xs font-medium text-slate-500">Display Name</dt>
              <dd class="mt-1 font-semibold text-slate-900 dark:text-white">
                {{ user.displayName ?? '—' }}
              </dd>
            </div>
            <div>
              <dt class="text-xs font-medium text-slate-500">Email</dt>
              <dd class="mt-1 font-mono text-xs text-slate-900 dark:text-white">
                {{ user.email }}
              </dd>
            </div>
            <div>
              <dt class="text-xs font-medium text-slate-500">Auth0 Subject (`sub`)</dt>
              <dd class="mt-1 break-all font-mono text-xs text-slate-700 dark:text-slate-300">
                {{ user.auth0UserId }}
              </dd>
            </div>
            <div>
              <dt class="text-xs font-medium text-slate-500">Email Verification</dt>
              <dd class="mt-1">
                <app-status-badge [tone]="user.emailVerified ? 'success' : 'warning'">
                  {{ user.emailVerified ? 'Verified' : 'Unverified' }}
                </app-status-badge>
              </dd>
            </div>
            <div>
              <dt class="text-xs font-medium text-slate-500">Backend Record ID</dt>
              <dd class="mt-1 break-all font-mono text-xs text-slate-700 dark:text-slate-300">
                {{ user.id }}
              </dd>
            </div>
            <div>
              <dt class="text-xs font-medium text-slate-500">Last Backend Login</dt>
              <dd class="mt-1 text-xs text-slate-700 dark:text-slate-300">
                {{ user.lastLoginAt ?? 'Current session' }}
              </dd>
            </div>
          </dl>

          @if (authState.backendSyncError(); as syncErr) {
            <p
              role="status"
              class="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
            >
              Backend `/users/me` sync note: {{ syncErr }}
            </p>
          }
        </div>
      } @else {
        <app-state-feedback
          kind="empty"
          title="Not Signed In"
          description="Authenticate via Auth0 Universal Login to inspect your OIDC and backend profile."
          actionLabel="Sign In with Auth0"
          (actionTriggered)="navigateToLoginHint()"
        />
        <div class="text-center">
          <a
            [routerLink]="routes.AUTH_LOGIN"
            class="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            Go to /auth/login →
          </a>
        </div>
      }
    </div>
  `,
})
export class ProfileOverviewPageComponent {
  protected readonly authState = inject(AuthStateService);
  private readonly router = inject(Router);
  protected readonly routes = APP_ROUTES;

  protected navigateToLoginHint(): void {
    void this.router.navigate([APP_ROUTES.AUTH_LOGIN]);
  }
}
