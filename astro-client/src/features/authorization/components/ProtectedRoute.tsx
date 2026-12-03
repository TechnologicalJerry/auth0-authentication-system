import { useEffect, useState, type ReactNode } from 'react';
import { AlertTriangle, Loader2, LogIn, RefreshCw, ShieldCheck } from 'lucide-react';
import { AccessDenied } from '@/features/authorization/components/AccessDenied';
import { useAuthorization } from '@/features/authorization/hooks/useAuthorization';
import type { RouteAccessConfig } from '@/features/authorization/types/authorization.types';
import { sanitizeReturnTo } from '@/features/authentication/services/auth0.service';
import { APP_ROUTES } from '@/lib/constants/routes';
import { BUTTON_VARIANTS } from '@/lib/utils/ui-classes';

interface ProtectedRouteProps extends RouteAccessConfig {
  currentPath: string;
  redirectOnUnauthenticated?: boolean;
  children: ReactNode;
}

/**
 * Client-side Route Guard boundary for React Islands inside Astro pages.
 *
 * ARCHITECTURE NOTE:
 * Because astro-client uses Astro's static build with browser in-memory @auth0/auth0-react
 * tokens (no BFF HTTP-only session cookie middleware yet), this component protects UX flows,
 * prevents restricted views from mounting when unauthorized, and coordinates with authoritative
 * backend JWT + RBAC enforcement. Backend APIs remain the authoritative security boundary.
 */
export function ProtectedRoute({
  currentPath,
  requireAuth = true,
  requiredRoles = [],
  requireAllRoles = false,
  requiredPermissions = [],
  requireAllPermissions = false,
  allowSuperAdminOverride = true,
  redirectOnUnauthenticated = true,
  children,
}: ProtectedRouteProps) {
  const {
    isAuthenticated,
    isLoading,
    status,
    roles,
    error,
    errorStatusCode,
    evaluateRouteAccess,
    refreshAuthorization,
  } = useAuthorization();

  const [redirectTriggered, setRedirectTriggered] = useState(false);

  const safeReturnTo = sanitizeReturnTo(currentPath, APP_ROUTES.DASHBOARD);
  const loginHref = `${APP_ROUTES.LOGIN}?returnTo=${encodeURIComponent(safeReturnTo)}`;

  const needsRbacEvaluation = requiredRoles.length > 0 || requiredPermissions.length > 0;

  useEffect(() => {
    if (!redirectOnUnauthenticated || isLoading || !requireAuth || isAuthenticated) {
      return;
    }

    if (typeof window === 'undefined' || redirectTriggered) {
      return;
    }

    // Prevent redirect loops if already on /login or /signup
    if (
      window.location.pathname === APP_ROUTES.LOGIN ||
      window.location.pathname === APP_ROUTES.SIGNUP
    ) {
      return;
    }

    setRedirectTriggered(true);
    window.location.assign(loginHref);
  }, [isAuthenticated, isLoading, loginHref, redirectOnUnauthenticated, redirectTriggered, requireAuth]);

  // 1. Wait for Auth0 + backend authorization hydration before making access decisions
  if (isLoading || (isAuthenticated && needsRbacEvaluation && status === 'idle')) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="mx-auto my-10 flex max-w-lg flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <Loader2 className="h-8 w-8 animate-spin text-blue-600 dark:text-blue-400" />
        <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
          Verifying Session & Access Control
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          Synchronizing Auth0 identity state and backend RBAC permissions...
        </p>
      </div>
    );
  }

  // 2. Unauthenticated state -> redirect cleanly to /login with sanitized returnTo + accessible fallback CTA
  if (requireAuth && !isAuthenticated) {
    return (
      <section
        aria-labelledby="auth-required-heading"
        className="mx-auto my-10 max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h2
          id="auth-required-heading"
          className="mt-4 text-xl font-bold text-slate-900 dark:text-white"
        >
          Authentication Required
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          {redirectTriggered
            ? 'Redirecting you to Auth0 Universal Login to verify your session...'
            : 'Please sign in with Auth0 Universal Login to access this protected route.'}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <a
            href={loginHref}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium ${BUTTON_VARIANTS.primary}`}
          >
            <LogIn className="h-4 w-4" />
            Continue to Sign In
          </a>
          <a
            href={APP_ROUTES.HOME}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium ${BUTTON_VARIANTS.outline}`}
          >
            Back to Home
          </a>
        </div>
      </section>
    );
  }

  // 3. Backend authorization hydration failed while RBAC evaluation is required
  if (needsRbacEvaluation && status === 'error') {
    if (errorStatusCode === 403) {
      return (
        <AccessDenied
          title="Backend Access Denied"
          description={error ?? 'Your account does not satisfy backend RBAC requirements.'}
          requiredRoles={requiredRoles}
          requiredPermissions={requiredPermissions}
          currentRoles={roles}
          onRetry={() => void refreshAuthorization()}
        />
      );
    }

    return (
      <section
        role="alert"
        className="mx-auto my-8 max-w-xl rounded-2xl border border-amber-200 bg-white p-6 shadow-sm dark:border-amber-900/60 dark:bg-slate-900"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Unable to Verify RBAC Permissions
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {error ??
                'The backend RBAC service could not be reached. Restricted views remain locked until authorization claims are verified.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void refreshAuthorization()}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium ${BUTTON_VARIANTS.primary}`}
              >
                <RefreshCw className="h-4 w-4" />
                Retry Verification
              </button>
              <a
                href={APP_ROUTES.DASHBOARD}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium ${BUTTON_VARIANTS.outline}`}
              >
                Return to Dashboard
              </a>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // 4. Evaluate role and granular permission policies
  const evaluation = evaluateRouteAccess({
    requireAuth,
    requiredRoles,
    requireAllRoles,
    requiredPermissions,
    requireAllPermissions,
    allowSuperAdminOverride,
  });

  if (!evaluation.allowed) {
    return (
      <AccessDenied
        title={
          evaluation.reason === 'missing-role'
            ? 'Restricted Role Access'
            : 'Missing Granular Permission'
        }
        description={
          evaluation.reason === 'missing-role'
            ? 'This administrative section requires elevated RBAC role assignment on your backend user record.'
            : 'Your active roles do not include the specific granular permissions required for this view.'
        }
        requiredRoles={evaluation.missingRoles}
        requiredPermissions={evaluation.missingPermissions}
        currentRoles={roles}
        onRetry={() => void refreshAuthorization()}
      />
    );
  }

  return <>{children}</>;
}
