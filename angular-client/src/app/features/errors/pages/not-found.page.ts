import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_ROUTES } from '../../../core/config/routes.constants';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink, StatusBadgeComponent],
  template: `
    <section class="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
      <div
        class="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <app-status-badge tone="warning">HTTP 404 · Not Found</app-status-badge>
        <h1 class="mt-3 text-2xl font-bold text-slate-900 dark:text-white">Route Not Found</h1>
        <p class="mt-2 text-sm text-slate-600 dark:text-slate-400">
          The requested path does not exist within the Angular authentication client.
        </p>
        <div class="mt-6 flex justify-center gap-3 text-sm">
          <a
            [routerLink]="routes.DASHBOARD"
            class="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
          >
            Go to Dashboard
          </a>
          <a
            [routerLink]="routes.AUTH_LOGIN"
            class="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Sign In
          </a>
        </div>
      </div>
    </section>
  `,
})
export class NotFoundPageComponent {
  protected readonly routes = APP_ROUTES;
}
