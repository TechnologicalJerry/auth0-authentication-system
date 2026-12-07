import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_ROUTES } from '../../../core/config/routes.constants';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-unauthorized-page',
  imports: [RouterLink, StatusBadgeComponent],
  template: `
    <section class="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
      <div
        class="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <app-status-badge tone="danger">HTTP 403 · Forbidden</app-status-badge>
        <h1 class="mt-3 text-2xl font-bold text-slate-900 dark:text-white">Access Denied</h1>
        <p class="mt-2 text-sm text-slate-600 dark:text-slate-400">
          You do not hold the required role or granular permission to view this route.
        </p>
        <div class="mt-6 flex justify-center gap-3 text-sm">
          <a
            [routerLink]="routes.DASHBOARD"
            class="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
          >
            Back to Dashboard
          </a>
        </div>
      </div>
    </section>
  `,
})
export class UnauthorizedPageComponent {
  protected readonly routes = APP_ROUTES;
}
