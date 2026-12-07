import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_ENVIRONMENT, CORE_APP_METADATA } from '../../../core/config/app.config.tokens';
import { APP_ROUTES } from '../../../core/config/routes.constants';
import { AuthStateService } from '../../../core/services/auth-state.service';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-dashboard-home-page',
  imports: [RouterLink, AppButtonComponent, LoadingSpinnerComponent, StatusBadgeComponent],
  template: `
    @if (authState.isLoading()) {
      <div
        class="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <app-loading-spinner size="lg" label="Verifying Auth0 authentication session..." />
      </div>
    } @else {
      <div class="space-y-6">
        <div
          class="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <div>
            <app-status-badge [tone]="authState.isAuthenticated() ? 'success' : 'neutral'">
              {{ authState.isAuthenticated() ? 'Auth0 Authenticated · PKCE' : 'Unauthenticated' }}
            </app-status-badge>
            <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {{ env.appName }} — Dashboard
            </h1>
            <p class="mt-1 text-sm text-slate-600 dark:text-slate-400">
              OIDC identity managed by Auth0 in-memory cache with automatic token attachment on
              trusted API origins.
            </p>
          </div>

          <div class="flex flex-wrap gap-2">
            @if (authState.isAuthenticated()) {
              <app-button
                variant="outline"
                size="sm"
                [loading]="authState.backendSyncing()"
                (clicked)="authState.syncBackendProfile()"
              >
                Sync Backend Profile
              </app-button>
              <app-button variant="secondary" size="sm" (clicked)="authState.logout()">
                Sign Out
              </app-button>
            } @else {
              <app-button
                variant="primary"
                size="sm"
                (clicked)="authState.loginWithRedirect({ returnUrl: routes.DASHBOARD })"
              >
                Sign In with Auth0
              </app-button>
            }
          </div>
        </div>

        @if (authState.user(); as currentUser) {
          <div class="grid gap-4 sm:grid-cols-3">
            <div
              class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Authenticated Subject
              </p>
              <p class="mt-2 truncate font-mono text-xs font-bold text-slate-900 dark:text-white">
                {{ currentUser.auth0UserId }}
              </p>
              <p class="mt-1 text-xs text-slate-500">{{ currentUser.email }}</p>
            </div>

            <div
              class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Email Verification
              </p>
              <p class="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                {{ currentUser.emailVerified ? 'Verified' : 'Pending Verification' }}
              </p>
              <a
                [routerLink]="routes.AUTH_VERIFY_EMAIL"
                class="mt-1 inline-block text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                Manage verification →
              </a>
            </div>

            <div
              class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Backend Sync
              </p>
              <p class="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                {{ authState.backendSyncError() ? 'Backend Unavailable' : 'Active / Ready' }}
              </p>
              <p class="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                {{ authState.backendSyncError() ?? env.api.baseUrl }}
              </p>
            </div>
          </div>

          <div
            class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 class="text-sm font-semibold text-slate-900 dark:text-white">
              Authenticated Workspace Links
            </h2>
            <p class="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Client route guards prevent unauthorized navigation; backend APIs remain the authoritative security boundary across {{ meta.ecosystemBackends.join(', ') }}.
            </p>
            <div class="mt-4 flex flex-wrap gap-2 text-xs">
              <a
                [routerLink]="routes.PROFILE"
                class="rounded-lg border border-slate-200 px-3 py-1.5 font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                View User Profile
              </a>
              <a
                [routerLink]="routes.AUTH_VERIFY_EMAIL"
                class="rounded-lg border border-slate-200 px-3 py-1.5 font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                Email Verification Status
              </a>
            </div>
          </div>
        }
      </div>
    }
  `,
})
export class DashboardHomePageComponent {
  protected readonly env = inject(APP_ENVIRONMENT);
  protected readonly meta = inject(CORE_APP_METADATA);
  protected readonly authState = inject(AuthStateService);
  protected readonly routes = APP_ROUTES;
}
