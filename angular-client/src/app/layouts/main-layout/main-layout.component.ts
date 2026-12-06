import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { APP_ENVIRONMENT } from '../../core/config/app.config.tokens';
import { APP_ROUTES } from '../../core/config/routes.constants';
import type { NavigationItem } from '../../core/models/session.model';
import { AuthStateService } from '../../core/services/auth-state.service';
import { ThemeService } from '../../core/services/theme.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { InitialsPipe } from '../../shared/pipes/initials.pipe';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, StatusBadgeComponent, InitialsPipe],
  template: `
    <div class="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950">
      <!-- Sticky Top Navigation Bar -->
      <header
        class="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/85"
      >
        <div class="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div class="flex items-center gap-4">
            <button
              type="button"
              (click)="mobileNavOpen.set(!mobileNavOpen())"
              [attr.aria-expanded]="mobileNavOpen()"
              aria-label="Toggle workspace navigation"
              class="inline-flex rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
            >
              {{ mobileNavOpen() ? '✕' : '☰' }}
            </button>

            <a
              [routerLink]="routes.DASHBOARD"
              class="flex items-center gap-2.5 text-slate-900 dark:text-white"
            >
              <span
                class="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white"
              >
                A0
              </span>
              <span class="text-sm font-bold tracking-tight sm:text-base">
                {{ env.appShortName }}
              </span>
              <app-status-badge tone="primary">Phase 1</app-status-badge>
            </a>
          </div>

          <div class="flex items-center gap-2.5">
            <button
              type="button"
              (click)="theme.toggleTheme()"
              class="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {{ theme.resolvedTheme() === 'dark' ? 'Light' : 'Dark' }}
            </button>

            <a
              [routerLink]="routes.AUTH_LOGIN"
              class="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
            >
              Sign In
            </a>

            @if (authState.user(); as currentUser) {
              <div
                class="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-white"
              >
                {{ (currentUser.displayName ?? currentUser.email) | initials }}
              </div>
            }
          </div>
        </div>
      </header>

      <div class="flex flex-1 flex-col lg:flex-row">
        <!-- Responsive Sidebar Navigation -->
        <aside
          aria-label="Workspace Navigation"
          class="w-full shrink-0 border-b border-slate-200 bg-white p-4 lg:block lg:w-64 lg:border-r lg:border-b-0 dark:border-slate-800 dark:bg-slate-950"
          [class.hidden]="!mobileNavOpen()"
        >
          <div class="space-y-6">
            <div>
              <p class="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Workspace
              </p>
              <nav class="space-y-1">
                @for (item of workspaceNavItems; track item.id) {
                  <a
                    [routerLink]="item.route"
                    routerLinkActive="bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                    [routerLinkActiveOptions]="{ exact: item.exact ?? false }"
                    (click)="mobileNavOpen.set(false)"
                    class="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100"
                  >
                    <span>{{ item.label }}</span>
                    @if (item.badge) {
                      <app-status-badge tone="neutral">{{ item.badge }}</app-status-badge>
                    }
                  </a>
                }
              </nav>
            </div>

            <div>
              <p class="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Auth Foundations
              </p>
              <nav class="space-y-1">
                @for (item of authFoundationItems; track item.id) {
                  <a
                    [routerLink]="item.route"
                    routerLinkActive="bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                    (click)="mobileNavOpen.set(false)"
                    class="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100"
                  >
                    <span>{{ item.label }}</span>
                  </a>
                }
              </nav>
            </div>
          </div>
        </aside>

        <!-- Primary Route Content -->
        <main class="flex-1 p-6 sm:p-8">
          <div class="mx-auto max-w-6xl">
            <router-outlet />
          </div>
        </main>
      </div>
    </div>
  `,
})
export class MainLayoutComponent {
  protected readonly env = inject(APP_ENVIRONMENT);
  protected readonly theme = inject(ThemeService);
  protected readonly authState = inject(AuthStateService);
  protected readonly routes = APP_ROUTES;

  protected readonly mobileNavOpen = signal<boolean>(false);

  protected readonly workspaceNavItems: readonly NavigationItem[] = [
    { id: 'dash', label: 'Dashboard', route: APP_ROUTES.DASHBOARD, exact: true },
    { id: 'prof', label: 'Profile', route: APP_ROUTES.PROFILE, exact: true },
    { id: 'sess', label: 'Sessions', route: APP_ROUTES.SESSIONS, exact: true },
  ];

  protected readonly authFoundationItems: readonly NavigationItem[] = [
    { id: 'login', label: 'Login Flow', route: APP_ROUTES.AUTH_LOGIN },
    { id: 'register', label: 'Registration', route: APP_ROUTES.AUTH_REGISTER },
    { id: 'forgot', label: 'Forgot Password', route: APP_ROUTES.AUTH_FORGOT_PASSWORD },
    { id: 'reset', label: 'Reset Password', route: APP_ROUTES.AUTH_RESET_PASSWORD },
    { id: 'verify', label: 'Email Verification', route: APP_ROUTES.AUTH_VERIFY_EMAIL },
  ];
}
