import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Globe, RefreshCw, Server, ShieldCheck } from 'lucide-react';
import { AUTH0_ROLES_CLAIM_NAMESPACE } from '@/features/authorization/constants/roles.constants';
import { appConfig } from '@/lib/config/app.config';
import { BUTTON_VARIANTS } from '@/lib/utils/ui-classes';
import { apiClient } from '@/services/api/api-client';
import { API_CONTRACT_REGISTRY } from '@/services/api/api-config';
import { isBackendApiError } from '@/services/api/api-error';
import type { BackendAuthStatusDto } from '@/services/api/api-types';

/**
 * Administrative System Configuration view (/admin/settings).
 * Displays only safe public configuration and live backend contract diagnostics — never private secrets.
 */
export function AdminSettingsView() {
  const [authStatus, setAuthStatus] = useState<BackendAuthStatusDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStatus = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.getAuthStatus(signal);
      if (!signal?.aborted) setAuthStatus(res.data);
    } catch (err) {
      if (!signal?.aborted) {
        setError(isBackendApiError(err) ? err.message : 'Unable to reach /api/v1/auth/status.');
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadStatus(controller.signal);
    return () => controller.abort();
  }, [loadStatus]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <Server className="mt-0.5 h-5 w-5 text-blue-600 dark:text-blue-400" />
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              System & Auth0 Integration Settings
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Public runtime configuration and backend API contract diagnostics. Auth0 client secrets and signing keys are strictly excluded.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadStatus()}
          disabled={loading}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium disabled:opacity-60 ${BUTTON_VARIANTS.outline}`}
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Re-check Backend
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Astro Client Public Environment
            </h3>
          </div>
          <dl className="mt-4 space-y-2.5 text-xs">
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Auth0 Domain</dt>
              <dd className="mt-0.5 font-mono text-slate-900 dark:text-white">
                {appConfig.auth0.domain}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Auth0 Audience</dt>
              <dd className="mt-0.5 break-all font-mono text-slate-900 dark:text-white">
                {appConfig.auth0.audience}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Redirect URI</dt>
              <dd className="mt-0.5 break-all font-mono text-slate-900 dark:text-white">
                {appConfig.auth0.redirectUri}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Roles Claim Namespace</dt>
              <dd className="mt-0.5 break-all font-mono text-slate-900 dark:text-white">
                {AUTH0_ROLES_CLAIM_NAMESPACE}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Backend API Base URL</dt>
              <dd className="mt-0.5 break-all font-mono text-slate-900 dark:text-white">
                {appConfig.api.baseUrl}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Backend Auth0 Verification Status
            </h3>
          </div>
          {error ? (
            <p className="mt-4 text-xs text-rose-600 dark:text-rose-400">{error}</p>
          ) : (
            <dl className="mt-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Provider Status</dt>
                <dd className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {authStatus?.configured ? 'Configured' : authStatus?.status ?? 'Unknown'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Reported Domain</dt>
                <dd className="mt-0.5 font-mono text-slate-900 dark:text-white">
                  {authStatus?.domain ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Reported Issuer</dt>
                <dd className="mt-0.5 break-all font-mono text-slate-900 dark:text-white">
                  {authStatus?.issuer ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Reported Audience</dt>
                <dd className="mt-0.5 break-all font-mono text-slate-900 dark:text-white">
                  {authStatus?.audience ?? '—'}
                </dd>
              </div>
            </dl>
          )}
        </div>
      </div>

      {/* API Contract Registry */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Backend API Contract Availability
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                <th className="px-4 py-2.5 font-semibold">Method & Path</th>
                <th className="px-4 py-2.5 font-semibold">Contract Status</th>
                <th className="px-4 py-2.5 font-semibold">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {API_CONTRACT_REGISTRY.map((entry) => (
                <tr key={`${entry.method}-${entry.path}`}>
                  <td className="px-4 py-2.5 font-mono font-medium text-slate-900 dark:text-white">
                    {entry.method} {entry.path}
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        entry.status === 'implemented'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      }`}
                    >
                      {entry.status === 'implemented' ? 'Implemented' : 'Pending Backend'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">
                    {entry.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
