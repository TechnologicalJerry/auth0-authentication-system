import { ArrowLeft, KeyRound, Lock, RefreshCw, ShieldAlert } from 'lucide-react';
import { APP_ROUTES } from '@/lib/constants/routes';
import { BUTTON_VARIANTS } from '@/lib/utils/ui-classes';

interface AccessDeniedProps {
  title?: string;
  description?: string;
  requiredRoles?: readonly string[];
  requiredPermissions?: readonly string[];
  currentRoles?: readonly string[];
  isErrorState?: boolean;
  onRetry?: () => void;
  showAuthorizationLink?: boolean;
}

/**
 * Accessible HTTP 403 / Authorization Denied presentation component.
 * Never leaks internal token payloads or sensitive backend diagnostics.
 */
export function AccessDenied({
  title = 'Access Denied',
  description = 'Your current account does not hold the role or granular permission required to view this section. Authorization decisions are enforced by the backend RBAC layer.',
  requiredRoles = [],
  requiredPermissions = [],
  currentRoles = [],
  isErrorState = false,
  onRetry,
  showAuthorizationLink = true,
}: AccessDeniedProps) {
  return (
    <section
      aria-labelledby="access-denied-heading"
      role="alert"
      className="mx-auto my-8 max-w-2xl rounded-2xl border border-rose-200 bg-white p-6 shadow-sm sm:p-8 dark:border-rose-900/60 dark:bg-slate-900"
    >
      <div className="flex flex-col items-start gap-4 sm:flex-row">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
          {isErrorState ? <ShieldAlert className="h-6 w-6" /> : <Lock className="h-6 w-6" />}
        </div>

        <div className="min-w-0 flex-1 space-y-4">
          <div>
            <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
              {isErrorState ? 'Authorization Verification Issue' : 'HTTP 403 · Insufficient Access'}
            </span>
            <h2
              id="access-denied-heading"
              className="mt-2 text-xl font-bold tracking-tight text-slate-900 dark:text-white"
            >
              {title}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {description}
            </p>
          </div>

          {(requiredRoles.length > 0 || requiredPermissions.length > 0 || currentRoles.length > 0) && (
            <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-950/60">
              {requiredRoles.length > 0 && (
                <div>
                  <p className="font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Required Roles
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {requiredRoles.map((role) => (
                      <code
                        key={role}
                        className="rounded bg-rose-100/80 px-2 py-0.5 font-mono text-[11px] font-medium text-rose-800 dark:bg-rose-950/70 dark:text-rose-200"
                      >
                        {role}
                      </code>
                    ))}
                  </div>
                </div>
              )}

              {requiredPermissions.length > 0 && (
                <div>
                  <p className="font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Required Permissions
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {requiredPermissions.map((perm) => (
                      <code
                        key={perm}
                        className="rounded bg-amber-100/80 px-2 py-0.5 font-mono text-[11px] font-medium text-amber-800 dark:bg-amber-950/70 dark:text-amber-200"
                      >
                        {perm}
                      </code>
                    ))}
                  </div>
                </div>
              )}

              {currentRoles.length > 0 && (
                <div className="sm:col-span-2">
                  <p className="font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Your Active Roles
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {currentRoles.map((role) => (
                      <code
                        key={role}
                        className="rounded bg-slate-200 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-800 dark:bg-slate-800 dark:text-slate-200"
                      >
                        {role}
                      </code>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium ${BUTTON_VARIANTS.primary}`}
              >
                <RefreshCw className="h-4 w-4" />
                Re-check Access
              </button>
            )}
            <a
              href={APP_ROUTES.DASHBOARD}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium ${BUTTON_VARIANTS.outline}`}
            >
              <ArrowLeft className="h-4 w-4" />
              Return to Dashboard
            </a>
            {showAuthorizationLink && (
              <a
                href={APP_ROUTES.ACCOUNT_AUTHORIZATION}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium ${BUTTON_VARIANTS.ghost}`}
              >
                <KeyRound className="h-4 w-4" />
                Inspect My Roles & Permissions
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
