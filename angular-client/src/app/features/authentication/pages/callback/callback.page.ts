import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { APP_ROUTES } from '../../../../core/config/routes.constants';
import { AuthStateService } from '../../../../core/services/auth-state.service';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-auth-callback-page',
  imports: [RouterLink, LoadingSpinnerComponent, StatusBadgeComponent],
  template: `
    <div class="space-y-5 text-center">
      @if (callbackError() || authState.lastError(); as err) {
        <div class="space-y-4">
          <div class="flex justify-center">
            <app-status-badge tone="danger">OAuth Callback Failed</app-status-badge>
          </div>
          <h2 class="text-xl font-bold text-slate-900 dark:text-white">
            Unable to Complete Sign In
          </h2>
          <p role="alert" class="text-sm text-rose-600 dark:text-rose-400">
            {{ callbackError() ?? err?.message }}
          </p>
          <div class="flex flex-wrap justify-center gap-3 pt-2">
            <a
              [routerLink]="routes.AUTH_LOGIN"
              class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Return to Sign In
            </a>
            <a
              [routerLink]="routes.DASHBOARD"
              class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Workspace Home
            </a>
          </div>
        </div>
      } @else {
        <div class="space-y-4 py-4">
          <div class="flex justify-center">
            <app-status-badge tone="primary">Auth0 PKCE Exchange</app-status-badge>
          </div>
          <h2 class="text-xl font-bold text-slate-900 dark:text-white">
            Completing Authentication
          </h2>
          <p class="text-sm text-slate-600 dark:text-slate-400">
            Verifying authorization code and restoring your requested destination...
          </p>
          <div class="flex justify-center pt-2">
            <app-loading-spinner size="lg" label="Finalizing Auth0 session..." />
          </div>
        </div>
      }
    </div>
  `,
})
export class AuthCallbackPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly authState = inject(AuthStateService);
  protected readonly routes = APP_ROUTES;

  protected readonly callbackError = signal<string | null>(null);

  public ngOnInit(): void {
    const queryMap = this.route.snapshot.queryParamMap;
    const errorCode = queryMap.get('error');
    const errorDescription = queryMap.get('error_description');

    if (errorCode) {
      this.callbackError.set(
        errorDescription || `Auth0 returned an authorization error (${errorCode}).`,
      );
      return;
    }

    if (this.authState.isReady() && this.authState.isAuthenticated()) {
      void this.router.navigate([APP_ROUTES.DASHBOARD]);
    }
  }
}
