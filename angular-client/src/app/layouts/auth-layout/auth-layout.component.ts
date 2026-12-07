import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { APP_ENVIRONMENT } from '../../core/config/app.config.tokens';
import { APP_ROUTES } from '../../core/config/routes.constants';
import { ThemeService } from '../../core/services/theme.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, RouterLink, StatusBadgeComponent],
  template: `
    <div class="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950">
      <header
        class="border-b border-slate-200/80 bg-white/85 px-4 py-3 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/85"
      >
        <div class="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <a
            [routerLink]="routes.DASHBOARD"
            class="flex items-center gap-2.5 text-slate-900 transition-opacity hover:opacity-90 dark:text-white"
          >
            <span
              class="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white"
            >
              A0
            </span>
            <span class="text-sm font-bold tracking-tight sm:text-base">
              {{ env.appShortName }}
            </span>
            <app-status-badge tone="primary">Phase 2 · Auth0</app-status-badge>
          </a>

          <div class="flex items-center gap-3">
            <a
              [routerLink]="routes.DASHBOARD"
              class="text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              Workspace Shell →
            </a>
            <button
              type="button"
              (click)="theme.toggleTheme()"
              class="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {{ theme.resolvedTheme() === 'dark' ? 'Light' : 'Dark' }}
            </button>
          </div>
        </div>
      </header>

      <main class="flex flex-1 items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        <div class="grid w-full max-w-5xl items-center gap-10 lg:grid-cols-12">
          <!-- Architecture Overview Column -->
          <section class="hidden space-y-5 lg:col-span-5 lg:block">
            <app-status-badge tone="neutral">Angular 22 · Standalone + SSR</app-status-badge>
            <h1 class="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Enterprise Auth0 Identity Platform
            </h1>
            <p class="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Architectural foundation prepared for Universal Login, PKCE token lifecycle,
              MFA, WebAuthn Passkeys, Social OAuth, and backend-enforced RBAC across the monorepo.
            </p>
            <dl class="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div class="flex justify-between gap-2">
                <dt class="text-slate-500">Auth Provider</dt>
                <dd class="font-mono font-medium text-slate-900 dark:text-white">Auth0 Universal Login</dd>
              </div>
              <div class="flex justify-between gap-2">
                <dt class="text-slate-500">Environment</dt>
                <dd class="font-mono font-medium uppercase text-slate-900 dark:text-white">
                  {{ env.name }}
                </dd>
              </div>
              <div class="flex justify-between gap-2">
                <dt class="text-slate-500">SSR Safety</dt>
                <dd class="font-medium text-emerald-700 dark:text-emerald-300">
                  Express 5 + Platform Guards
                </dd>
              </div>
            </dl>
          </section>

          <!-- Centered Authentication Card Outlet -->
          <section class="lg:col-span-7">
            <div
              class="mx-auto w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900"
            >
              <router-outlet />
            </div>
          </section>
        </div>
      </main>
    </div>
  `,
})
export class AuthLayoutComponent {
  protected readonly env = inject(APP_ENVIRONMENT);
  protected readonly theme = inject(ThemeService);
  protected readonly routes = APP_ROUTES;
}
