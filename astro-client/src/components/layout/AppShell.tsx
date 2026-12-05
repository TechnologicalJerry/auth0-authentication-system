import { Suspense, lazy, useState, type ReactNode } from 'react';
import { Loader2, Menu, Shield, X } from 'lucide-react';
import { appConfig } from '@/lib/config/app.config';
import {
  TOP_NAV_ITEMS,
  WORKSPACE_SIDEBAR_GROUPS,
  isNavItemVisible,
} from '@/lib/constants/navigation';
import { PERMISSIONS } from '@/lib/constants/permissions';
import { APP_ROUTES } from '@/lib/constants/routes';
import { getBadgeClasses } from '@/lib/utils/ui-classes';
import { AppErrorBoundary } from '@/components/common/AppErrorBoundary';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { AuthProvider } from '@/features/authentication/components/AuthProvider';
import { AuthStatus } from '@/features/authentication/components/AuthStatus';
import { LandingAuthActions } from '@/features/authentication/components/LandingAuthActions';
import { LoginView } from '@/features/authentication/components/LoginView';
import { SignupView } from '@/features/authentication/components/SignupView';
import { AuthCallbackView } from '@/features/authentication/components/AuthCallbackView';
import { AuthorizationProvider } from '@/features/authorization/components/AuthorizationProvider';
import { ProtectedRoute } from '@/features/authorization/components/ProtectedRoute';
import { AuthorizationDashboard } from '@/features/authorization/components/AuthorizationDashboard';
import { ADMIN_SECTION_ROLES } from '@/features/authorization/constants/roles.constants';
import { useAuthorization } from '@/features/authorization/hooks/useAuthorization';
import { NotificationProvider } from '@/features/notifications/components/NotificationProvider';
import { DashboardAuthView } from '@/features/dashboard/components/DashboardAuthView';
import { ProfileAuthView } from '@/features/profile/components/ProfileAuthView';
import { AccountOverview } from '@/features/account/components/AccountOverview';
import { ProfileEditor } from '@/features/account/components/ProfileEditor';
import { SecurityDashboard } from '@/features/account/components/SecurityDashboard';
import { ConnectedAccounts } from '@/features/account/components/ConnectedAccounts';
import { AccountPreferences } from '@/features/account/components/AccountPreferences';
import { EmailVerificationView } from '@/features/account/components/EmailVerificationView';
import { MFASecurityView } from '@/features/mfa/components/MFASecurityView';
import { PasskeysSecurityView } from '@/features/passkeys/components/PasskeysSecurityView';
import { useCurrentUser } from '@/features/authentication/hooks/useCurrentUser';

// Lazy-load heavy administrative, session, audit, and analytics modules
const AdminOverview = lazy(() =>
  import('@/features/administration/components/AdminOverview').then((m) => ({
    default: m.AdminOverview,
  })),
);
const AdminUsersManager = lazy(() =>
  import('@/features/administration/components/AdminUsersManager').then((m) => ({
    default: m.AdminUsersManager,
  })),
);
const AdminRolesManager = lazy(() =>
  import('@/features/administration/components/AdminRolesManager').then((m) => ({
    default: m.AdminRolesManager,
  })),
);
const AdminPermissionsManager = lazy(() =>
  import('@/features/administration/components/AdminPermissionsManager').then((m) => ({
    default: m.AdminPermissionsManager,
  })),
);
const AuditLogsDashboard = lazy(() =>
  import('@/features/administration/components/AuditLogsDashboard').then((m) => ({
    default: m.AuditLogsDashboard,
  })),
);
const SecurityEventsDashboard = lazy(() =>
  import('@/features/administration/components/SecurityEventsDashboard').then((m) => ({
    default: m.SecurityEventsDashboard,
  })),
);
const AuthAnalyticsDashboard = lazy(() =>
  import('@/features/administration/components/AuthAnalyticsDashboard').then((m) => ({
    default: m.AuthAnalyticsDashboard,
  })),
);
const AdminSettingsView = lazy(() =>
  import('@/features/administration/components/AdminSettingsView').then((m) => ({
    default: m.AdminSettingsView,
  })),
);
const SessionManagementView = lazy(() =>
  import('@/features/sessions/components/SessionManagementView').then((m) => ({
    default: m.SessionManagementView,
  })),
);

export type AppViewMode =
  | 'none'
  | 'landing'
  | 'login'
  | 'signup'
  | 'callback'
  | 'dashboard'
  | 'profile'
  | 'account'
  | 'account-profile'
  | 'account-security'
  | 'account-mfa'
  | 'account-passkeys'
  | 'account-connections'
  | 'account-sessions'
  | 'account-verify-email'
  | 'account-preferences'
  | 'account-authorization'
  | 'admin'
  | 'admin-users'
  | 'admin-roles'
  | 'admin-permissions'
  | 'admin-sessions'
  | 'admin-audit-logs'
  | 'admin-security-events'
  | 'admin-analytics'
  | 'admin-settings';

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

const DASHBOARD_VIEW_MODES: ReadonlySet<AppViewMode> = new Set([
  'dashboard',
  'profile',
  'account',
  'account-profile',
  'account-security',
  'account-mfa',
  'account-passkeys',
  'account-connections',
  'account-sessions',
  'account-verify-email',
  'account-preferences',
  'account-authorization',
  'admin',
  'admin-users',
  'admin-roles',
  'admin-permissions',
  'admin-sessions',
  'admin-audit-logs',
  'admin-security-events',
  'admin-analytics',
  'admin-settings',
]);

function IslandSuspenseFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <Loader2 className="h-6 w-6 animate-spin text-blue-600 dark:text-blue-400" />
      <p className="mt-2.5 text-sm font-medium text-slate-600 dark:text-slate-400">
        Loading workspace module...
      </p>
    </div>
  );
}

function InteractiveNavbar({ currentPath }: { currentPath: string }) {
  const { isAuthenticated } = useCurrentUser();
  const { hasAnyRole, hasAnyPermission, roles } = useAuthorization();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const visibleNavLinks = TOP_NAV_ITEMS.filter((item) =>
    isNavItemVisible(item, { isAuthenticated, hasAnyRole, hasAnyPermission }),
  );

  const isRouteActive = (href: string, exact?: boolean) =>
    exact || href === '/' ? currentPath === href : currentPath.startsWith(href);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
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
              <span className={`${getBadgeClasses('primary')} hidden sm:inline-flex`}>
                Auth0 RBAC
              </span>
            </div>
          </a>

          <nav aria-label="Primary Navigation" className="hidden items-center gap-1 md:flex">
            {visibleNavLinks.map((item) => {
              const active = isRouteActive(item.href, item.exact);
              return (
                <a
                  key={item.id}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
                      {item.badge}
                    </span>
                  )}
                </a>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {isAuthenticated && roles.length > 0 && (
            <a
              href={APP_ROUTES.ACCOUNT_AUTHORIZATION}
              title="Active primary RBAC role"
              className="hidden items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 lg:inline-flex dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Shield className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              <span className="font-mono">{roles[0]}</span>
            </a>
          )}
          <ThemeToggle />
          <div className="hidden sm:block">
            <AuthStatus />
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-primary-nav"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 md:hidden dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          id="mobile-primary-nav"
          aria-label="Mobile Navigation"
          className="border-t border-slate-200 bg-white px-4 py-3 md:hidden dark:border-slate-800 dark:bg-slate-950"
        >
          <div className="space-y-1">
            {visibleNavLinks.map((item) => {
              const active = isRouteActive(item.href, item.exact);
              return (
                <a
                  key={item.id}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium ${
                    active
                      ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
                      {item.badge}
                    </span>
                  )}
                </a>
              );
            })}
          </div>
          <div className="mt-3 border-t border-slate-200 pt-3 sm:hidden dark:border-slate-800">
            <AuthStatus />
          </div>
        </nav>
      )}
    </header>
  );
}

function DashboardFrame({
  currentPath,
  activeView,
  pageTitle,
  pageDescription,
}: {
  currentPath: string;
  activeView: AppViewMode;
  pageTitle?: string;
  pageDescription?: string;
}) {
  const { isAuthenticated } = useCurrentUser();
  const { hasAnyRole, hasAnyPermission } = useAuthorization();

  const renderProtectedContent = () => {
    switch (activeView) {
      case 'dashboard':
        return (
          <ProtectedRoute currentPath={currentPath}>
            <DashboardAuthView />
          </ProtectedRoute>
        );
      case 'profile':
        return (
          <ProtectedRoute currentPath={currentPath}>
            <ProfileAuthView />
          </ProtectedRoute>
        );
      case 'account':
        return (
          <ProtectedRoute currentPath={currentPath}>
            <AccountOverview />
          </ProtectedRoute>
        );
      case 'account-profile':
        return (
          <ProtectedRoute currentPath={currentPath}>
            <ProfileEditor />
          </ProtectedRoute>
        );
      case 'account-security':
        return (
          <ProtectedRoute currentPath={currentPath}>
            <SecurityDashboard />
          </ProtectedRoute>
        );
      case 'account-mfa':
        return (
          <ProtectedRoute currentPath={currentPath}>
            <MFASecurityView />
          </ProtectedRoute>
        );
      case 'account-passkeys':
        return (
          <ProtectedRoute currentPath={currentPath}>
            <PasskeysSecurityView />
          </ProtectedRoute>
        );
      case 'account-connections':
        return (
          <ProtectedRoute currentPath={currentPath}>
            <ConnectedAccounts />
          </ProtectedRoute>
        );
      case 'account-sessions':
        return (
          <ProtectedRoute currentPath={currentPath}>
            <Suspense fallback={<IslandSuspenseFallback />}>
              <SessionManagementView mode="account" />
            </Suspense>
          </ProtectedRoute>
        );
      case 'account-verify-email':
        return (
          <ProtectedRoute currentPath={currentPath}>
            <EmailVerificationView />
          </ProtectedRoute>
        );
      case 'account-preferences':
        return (
          <ProtectedRoute currentPath={currentPath}>
            <AccountPreferences />
          </ProtectedRoute>
        );
      case 'account-authorization':
        return (
          <ProtectedRoute currentPath={currentPath}>
            <AuthorizationDashboard />
          </ProtectedRoute>
        );
      case 'admin':
        return (
          <ProtectedRoute currentPath={currentPath} requiredRoles={ADMIN_SECTION_ROLES}>
            <Suspense fallback={<IslandSuspenseFallback />}>
              <AdminOverview />
            </Suspense>
          </ProtectedRoute>
        );
      case 'admin-users':
        return (
          <ProtectedRoute
            currentPath={currentPath}
            requiredPermissions={[PERMISSIONS.USERS_READ]}
          >
            <Suspense fallback={<IslandSuspenseFallback />}>
              <AdminUsersManager />
            </Suspense>
          </ProtectedRoute>
        );
      case 'admin-roles':
        return (
          <ProtectedRoute
            currentPath={currentPath}
            requiredPermissions={[PERMISSIONS.ROLES_READ]}
          >
            <Suspense fallback={<IslandSuspenseFallback />}>
              <AdminRolesManager />
            </Suspense>
          </ProtectedRoute>
        );
      case 'admin-permissions':
        return (
          <ProtectedRoute
            currentPath={currentPath}
            requiredPermissions={[PERMISSIONS.PERMISSIONS_READ]}
          >
            <Suspense fallback={<IslandSuspenseFallback />}>
              <AdminPermissionsManager />
            </Suspense>
          </ProtectedRoute>
        );
      case 'admin-sessions':
        return (
          <ProtectedRoute currentPath={currentPath} requiredRoles={ADMIN_SECTION_ROLES}>
            <Suspense fallback={<IslandSuspenseFallback />}>
              <SessionManagementView mode="admin" />
            </Suspense>
          </ProtectedRoute>
        );
      case 'admin-audit-logs':
        return (
          <ProtectedRoute
            currentPath={currentPath}
            requiredPermissions={[PERMISSIONS.AUDIT_LOGS_READ]}
          >
            <Suspense fallback={<IslandSuspenseFallback />}>
              <AuditLogsDashboard />
            </Suspense>
          </ProtectedRoute>
        );
      case 'admin-security-events':
        return (
          <ProtectedRoute
            currentPath={currentPath}
            requiredPermissions={[PERMISSIONS.AUDIT_LOGS_READ]}
          >
            <Suspense fallback={<IslandSuspenseFallback />}>
              <SecurityEventsDashboard />
            </Suspense>
          </ProtectedRoute>
        );
      case 'admin-analytics':
        return (
          <ProtectedRoute
            currentPath={currentPath}
            requiredRoles={ADMIN_SECTION_ROLES}
          >
            <Suspense fallback={<IslandSuspenseFallback />}>
              <AuthAnalyticsDashboard />
            </Suspense>
          </ProtectedRoute>
        );
      case 'admin-settings':
        return (
          <ProtectedRoute currentPath={currentPath} requiredRoles={ADMIN_SECTION_ROLES}>
            <Suspense fallback={<IslandSuspenseFallback />}>
              <AdminSettingsView />
            </Suspense>
          </ProtectedRoute>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <aside
        aria-label="Workspace Navigation"
        className="w-full shrink-0 border-b border-slate-200 bg-white p-4 lg:w-64 lg:border-r lg:border-b-0 dark:border-slate-800 dark:bg-slate-950"
      >
        <div className="space-y-5">
          {WORKSPACE_SIDEBAR_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) =>
              isNavItemVisible(item, { isAuthenticated, hasAnyRole, hasAnyPermission }),
            );

            if (visibleItems.length === 0) {
              return null;
            }

            return (
              <div key={group.id}>
                <div className="mb-2 px-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {group.label}
                  </p>
                </div>
                <nav
                  aria-label={group.label}
                  className="flex flex-row gap-1 overflow-x-auto lg:flex-col"
                >
                  {visibleItems.map((item) => {
                    const active = item.exact
                      ? currentPath === item.href
                      : currentPath.startsWith(item.href);

                    return (
                      <a
                        key={item.id}
                        href={item.href}
                        aria-current={active ? 'page' : undefined}
                        className={`flex items-center justify-between gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                          active
                            ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100'
                        }`}
                      >
                        <span>{item.label}</span>
                      </a>
                    );
                  })}
                </nav>
              </div>
            );
          })}

          {!isAuthenticated && (
            <p className="px-2 text-xs text-slate-500 dark:text-slate-400">
              Sign in with Auth0 Universal Login to unlock workspace and RBAC sections.
            </p>
          )}
        </div>
      </aside>

      <main className="flex-1 bg-slate-50/70 p-6 sm:p-8 dark:bg-slate-950/40">
        <div className="mx-auto max-w-6xl space-y-6">
          {(pageTitle || pageDescription) && (
            <header className="border-b border-slate-200 pb-5 dark:border-slate-800">
              {pageTitle && (
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                  {pageTitle}
                </h1>
              )}
              {pageDescription && (
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                  {pageDescription}
                </p>
              )}
            </header>
          )}
          <AppErrorBoundary>{renderProtectedContent()}</AppErrorBoundary>
        </div>
      </main>
    </div>
  );
}

function AuthCardFrame({
  activeView,
  heading,
  subheading,
}: {
  activeView: AppViewMode;
  heading?: string;
  subheading?: string;
}) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <a
            href={APP_ROUTES.HOME}
            className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <img src="/images/auth0-shield.svg" alt="" className="h-7 w-7" width="28" height="28" />
          </a>
          {heading && (
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {heading}
            </h1>
          )}
          {subheading && (
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{subheading}</p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {activeView === 'login' && <LoginView />}
          {activeView === 'signup' && <SignupView />}
          {activeView === 'callback' && <AuthCallbackView />}
        </div>
      </div>
    </main>
  );
}

/**
 * Single React Island boundary providing Auth0Provider + AuthorizationProvider + NotificationProvider across Astro pages.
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
  const isDashboardMode = DASHBOARD_VIEW_MODES.has(activeView);
  const isAuthCardMode =
    activeView === 'login' || activeView === 'signup' || activeView === 'callback';

  return (
    <AppErrorBoundary>
      <AuthProvider>
        <AuthorizationProvider>
          <NotificationProvider>
            <div className="flex flex-1 flex-col">
              {showHeader && <InteractiveNavbar currentPath={currentPath} />}

              {activeView === 'landing' && (
                <>
                  <div className="border-b border-slate-200/80 bg-white/60 py-5 dark:border-slate-800/80 dark:bg-slate-900/40">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                      <LandingAuthActions />
                    </div>
                  </div>
                  <main className="flex-1">{children}</main>
                </>
              )}

              {isDashboardMode && (
                <DashboardFrame
                  currentPath={currentPath}
                  activeView={activeView}
                  pageTitle={pageTitle}
                  pageDescription={pageDescription}
                />
              )}

              {isAuthCardMode && (
                <AuthCardFrame
                  activeView={activeView}
                  heading={heading}
                  subheading={subheading}
                />
              )}

              {!isDashboardMode && !isAuthCardMode && activeView !== 'landing' && (
                <main className="flex-1">{children}</main>
              )}
            </div>
          </NotificationProvider>
        </AuthorizationProvider>
      </AuthProvider>
    </AppErrorBoundary>
  );
}
