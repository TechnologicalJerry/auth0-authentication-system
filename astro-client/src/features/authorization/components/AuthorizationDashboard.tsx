import {
  CheckCircle2,
  KeyRound,
  RefreshCw,
  Shield,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  CANONICAL_PERMISSION_LIST,
  WILDCARD_PERMISSION,
} from '@/features/authorization/constants/permissions.constants';
import { CANONICAL_ROLE_LIST } from '@/features/authorization/constants/roles.constants';
import { useAuthorization } from '@/features/authorization/hooks/useAuthorization';
import { APP_ROUTES } from '@/lib/constants/routes';
import { BUTTON_VARIANTS } from '@/lib/utils/ui-classes';

/**
 * Displays the authenticated user's resolved RBAC roles, granular permissions,
 * Auth0 token claim diagnostics, and backend synchronization state.
 */
export function AuthorizationDashboard() {
  const {
    status,
    isLoading,
    roles,
    permissions,
    scopes,
    backendUser,
    tokenClaims,
    sources,
    notes,
    lastSyncedAt,
    error,
    isAdmin,
    isSuperAdmin,
    hasRole,
    hasPermission,
    refreshAuthorization,
  } = useAuthorization();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Active Authorization Context
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Synchronized from backend RBAC endpoints (<code className="font-mono text-xs">/users/me</code>{' '}
            &amp; <code className="font-mono text-xs">/auth/me</code>) alongside non-authoritative Auth0 access token claim inspection.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {isAdmin && (
            <a
              href={APP_ROUTES.ADMIN}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium ${BUTTON_VARIANTS.outline}`}
            >
              <Shield className="h-4 w-4" />
              Open Admin Area
            </a>
          )}
          <button
            type="button"
            onClick={() => void refreshAuthorization()}
            disabled={isLoading}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium disabled:opacity-60 ${BUTTON_VARIANTS.primary}`}
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            {isLoading ? 'Refreshing...' : 'Refresh Claims'}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {error}
        </div>
      )}

      {notes.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          <ul className="list-disc space-y-1 pl-4">
            {notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Summary metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Sync Status</p>
          <p className="mt-1 text-lg font-bold capitalize text-slate-900 dark:text-white">
            {status}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {lastSyncedAt ? `Updated ${new Date(lastSyncedAt).toLocaleTimeString()}` : 'Pending sync'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Assigned Roles</p>
          <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">{roles.length}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {isSuperAdmin ? 'SUPER_ADMIN wildcard active' : isAdmin ? 'Administrative tier' : 'Standard tier'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Effective Permissions
          </p>
          <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
            {permissions.includes(WILDCARD_PERMISSION) || isSuperAdmin ? 'All (*)' : permissions.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Granular RBAC operations
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">OAuth Scopes</p>
          <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">{scopes.length}</p>
          <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
            {scopes.length > 0 ? scopes.join(' ') : 'No scopes reported'}
          </p>
        </div>
      </div>

      {/* Role Evaluation Matrix */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Canonical System Roles (5)
          </h3>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {CANONICAL_ROLE_LIST.map((roleMeta) => {
            const active = roles.includes(roleMeta.name);
            const effectiveThroughOverride = !active && isSuperAdmin;
            return (
              <div
                key={roleMeta.name}
                className={`rounded-xl border p-4 ${
                  active
                    ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                    : 'border-slate-200 bg-slate-50/40 dark:border-slate-800 dark:bg-slate-950/30'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <code className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                      {roleMeta.name}
                    </code>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      ({roleMeta.tierLabel})
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      active
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : effectiveThroughOverride
                          ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                          : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {active ? 'Assigned' : effectiveThroughOverride ? 'SUPER_ADMIN Override' : 'Not Assigned'}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {roleMeta.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Granular Permissions Evaluation */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Granular Permission Matrix (13)
            </h3>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Authoritative enforcement on backend APIs
          </span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-semibold">Permission</th>
                <th className="py-2.5 pr-4 font-semibold">Category</th>
                <th className="py-2.5 pr-4 font-semibold">Description</th>
                <th className="py-2.5 text-right font-semibold">Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {CANONICAL_PERMISSION_LIST.map((perm) => {
                const granted = hasPermission(perm.name);
                return (
                  <tr key={perm.name} className="text-xs sm:text-sm">
                    <td className="py-2.5 pr-4 font-mono text-xs font-medium text-slate-900 dark:text-white">
                      {perm.name}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-slate-600 dark:text-slate-400">
                      {perm.category}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-slate-600 dark:text-slate-400">
                      {perm.description}
                    </td>
                    <td className="py-2.5 text-right">
                      {granted ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Granted
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                          <XCircle className="h-3.5 w-3.5" />
                          Denied
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Diagnostic Provenance */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          Authorization Source Provenance
        </h3>
        <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-950/50">
            <p className="font-semibold text-slate-700 dark:text-slate-300">Resolved Sources</p>
            <p className="mt-1 font-mono text-slate-600 dark:text-slate-400">
              {sources.length > 0 ? sources.join(', ') : 'None yet'}
            </p>
            {backendUser && (
              <p className="mt-1 text-slate-500 dark:text-slate-400">
                Backend Record ID: <code className="font-mono">{backendUser.id}</code>
              </p>
            )}
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-950/50">
            <p className="font-semibold text-slate-700 dark:text-slate-300">
              Access Token Claim Inspection (Client UX Only)
            </p>
            <p className="mt-1 text-slate-600 dark:text-slate-400">
              Custom Roles Claim Count: {tokenClaims?.customRoles.length ?? 0} · Token Permissions:{' '}
              {tokenClaims?.permissions.length ?? 0}
            </p>
            <p className="mt-1 text-slate-500 dark:text-slate-400">
              Admin Gate Check: {hasRole('ADMIN') || hasRole('SUPER_ADMIN') ? 'Permitted' : 'Restricted'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
