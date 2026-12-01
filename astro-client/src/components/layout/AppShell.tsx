import type { ReactNode } from 'react';
import { appConfig } from '@/lib/config/app.config';
import { APP_ROUTES } from '@/lib/constants/routes';
import { getBadgeClasses } from '@/lib/utils/ui-classes';
import { AuthProvider } from '@/features/authentication/components/AuthProvider';
import { AuthStatus } from '@/features/authentication/components/AuthStatus';
import { LandingAuthActions } from '@/features/authentication/components/LandingAuthActions';
import { LoginView } from '@/features/authentication/components/LoginView';
import { SignupView } from '@/features/authentication/components/SignupView';
import { AuthCallbackView } from '@/features/authentication/components/AuthCallbackView';
import { DashboardAuthView } from '@/features/dashboard/components/DashboardAuthView';
import { ProfileAuthView } from '@/features/profile/components/ProfileAuthView';
import { useCurrentUser } from '@/features/authentication/hooks/useCurrentUser';
import { ThemeToggle } from '@/components/common/ThemeToggle';

export type AppViewMode =
  | 'none'
  | 'landing'
  | 'login'
  | 'signup'
  | 'callback'
  | 'dashboard'
  | 'profile';

interface AppShellProps {
  currentPath: string;
  activeView?: AppViewMode;
  showHeader?: boolean;
  pageTitle?: string;
  pageDescription?: string;
  heading?: string;
  subheading?: string;
  children?: ReactNode;
}

function InteractiveNavbar({ currentPath }: { currentPath: string }) {
  const { isAuthenticated } = useCurrentUser();

  const navLinks = [
    { label: 'Overview', href: APP_ROUTES.HOME, show: true },
    { label: 'Dashboard', href: APP_ROUTES.DASHBOARD, show: true },
    { label: 'Profile', href: APP_ROUTES.PROFILE, show: isAuthenticated || currentPath.startsWith(APP_ROUTES.PROFILE) },
  ].filter((item) => item.show);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <a
            href={APP_ROUTES.HOME}
            className="flex items-center gap-2.5 text-slate-900 transition-opacity hover:opacity-90 dark:text-slate-100"
          >
            <img src="/images/auth0-shield.svg" alt="" className="h-8 w-8" width="32" height="32" />
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold tracking-tight sm:text-base">
                {appConfig.app.shortName}
              </span>
              <span className={getBadgeClasses('primary', 'hidden sm:inline-flex')}>Phase 2</span>
            </div>
          </a>

          <nav aria-label="Primary Navigation" className="hidden items-center gap-1 md:flex">
            {navLinks.map((item) => {
              const isActive =
                item.href === '/' ? currentPath === '/' : currentPath.startsWith(item.href);
              return (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={[
                    'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100',
                  ].join(' ')}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <AuthStatus currentPath={currentPath} />
        </div>
      </div>
    </header>
  );
}

function DashboardFrame({
  currentPath,
  pageTitle,
  pageDescription,
  children,
}: {
  currentPath: string;
  pageTitle?: string;
  pageDescription?: string;
  children: ReactNode;
}) {
  const { isAuthenticated } = useCurrentUser();

  const sidebarItems = [
    { label: 'Dashboard Overview', href: APP_ROUTES.DASHBOARD, badge: undefined },
    { label: 'User Profile', href: APP_ROUTES.PROFILE, badge: undefined },
    { label: 'RBAC & Roles', href: APP_ROUTES.FORBIDDEN, badge: 'Phase 3' },
  ];

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col lg:flex-row">
      <aside
        aria-label="Workspace Navigation"
        className="w-full shrink-0 border-b border-slate-200 bg-white p-4 lg:w-64 lg:border-r lg:border-b-0 dark:border-slate-800 dark:bg-slate-950"
      >
        <div className="mb-4 px-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Workspace
          </p>
        </div>
        <nav className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
          {sidebarItems.map((item) => {
            const active = currentPath.startsWith(item.href);
            return (
              <a
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={[
                  'flex items-center justify-between gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100',
                ].join(' ')}
              >
                <span>{item.label}</span>
                {item.badge && (
                  <span className={getBadgeClasses('default', 'text-[10px]')}>{item.badge}</span>
                )}
              </a>
            );
          })}
        </nav>
      </aside>

      <div className="flex-1 bg-slate-50/50 p-6 sm:p-8 dark:bg-slate-950/30">
        <div className="mx-auto max-w-5xl space-y-6">
          <header className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center dark:border-slate-800">
            <div className="space-y-1">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {pageTitle ?? 'Workspace'}
              </h1>
              {pageDescription && (
                <p className="text-sm text-slate-600 dark:text-slate-400">{pageDescription}</p>
              )}
            </div>
            <span className={getBadgeClasses(isAuthenticated ? 'success' : 'warning')}>
              {isAuthenticated ? 'Auth0 Session Active' : 'Unauthenticated'}
            </span>
          </header>

          {children}
        </div>
      </div>
    </div>
  );
}

function AuthCardFrame({
  heading,
  subheading,
  children,
}: {
  heading?: string;
  subheading?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex min-h-[calc(100vh-9rem)] items-center py-12">
      <div className="mx-auto flex w-full max-w-7xl justify-center px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-2 text-center">
            <img
              src="/images/auth0-shield.svg"
              alt="Auth0 Authentication System"
              className="mx-auto h-12 w-12"
              width="48"
              height="48"
            />
            {heading && (
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {heading}
              </h1>
            )}
            {subheading && (
              <p className="text-sm text-slate-600 dark:text-slate-400">{subheading}</p>
            )}
          </div>
          {children}
        </div>
      </div>
    </section>
  );
}

/**
 * Single unified React application boundary for Astro pages.
 * Guarantees all interactive auth components share one Auth0Provider context.
 */
export function AppShell({
  currentPath,
  activeView = 'none',
  showHeader = true,
  pageTitle,
  pageDescription,
  heading,
  subheading,
  children,
}: AppShellProps) {
  return (
    <AuthProvider>
      {showHeader && <InteractiveNavbar currentPath={currentPath} />}
      <main className="flex-1">
        {activeView === 'landing' && (
          <div className="mx-auto max-w-3xl px-4 pt-16 text-center sm:px-6 sm:pt-24 lg:px-8">
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className={getBadgeClasses('primary')}>
                  Phase 2: Auth0 Universal Login &amp; PKCE
                </span>
                <span className={getBadgeClasses('default')}>Astro Islands + React</span>
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
                Enterprise Authentication Platform for Modern Web Teams
              </h1>

              <p className="mx-auto max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-400">
                Production-ready Astro frontend integrated with{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm dark:bg-slate-800">
                  @auth0/auth0-react
                </code>{' '}
                using OAuth 2.0 Authorization Code Flow with PKCE and in-memory token management.
              </p>

              <LandingAuthActions />
            </div>
          </div>
        )}

        {activeView === 'login' && (
          <AuthCardFrame heading={heading} subheading={subheading}>
            <LoginView />
          </AuthCardFrame>
        )}

        {activeView === 'signup' && (
          <AuthCardFrame heading={heading} subheading={subheading}>
            <SignupView />
          </AuthCardFrame>
        )}

        {activeView === 'callback' && (
          <AuthCardFrame heading={heading} subheading={subheading}>
            <AuthCallbackView />
          </AuthCardFrame>
        )}

        {activeView === 'dashboard' && (
          <DashboardFrame
            currentPath={currentPath}
            pageTitle={pageTitle}
            pageDescription={pageDescription}
          >
            <DashboardAuthView />
          </DashboardFrame>
        )}

        {activeView === 'profile' && (
          <DashboardFrame
            currentPath={currentPath}
            pageTitle={pageTitle}
            pageDescription={pageDescription}
          >
            <ProfileAuthView />
          </DashboardFrame>
        )}

        {children}
      </main>
    </AuthProvider>
  );
}
