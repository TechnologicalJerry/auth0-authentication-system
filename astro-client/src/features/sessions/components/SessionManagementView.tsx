import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Globe,
  Info,
  Laptop,
  LogOut,
  RefreshCw,
  Search,
  Shield,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '@/features/administration/components/shared/ConfirmDialog';
import { useNotifications } from '@/features/notifications/hooks/useNotifications';
import { APP_ROUTES } from '@/lib/constants/routes';
import { formatDateTime } from '@/lib/utils/format';
import { BUTTON_VARIANTS, INPUT_BASE_CLASSES } from '@/lib/utils/ui-classes';
import { apiClient } from '@/services/api/api-client';
import { isBackendApiError } from '@/services/api/api-error';
import type { ApplicationSessionDto } from '@/services/api/api-types';

interface SessionManagementViewProps {
  mode: 'account' | 'admin';
}

/**
 * Shared Session Management console for personal (/account/sessions) and
 * administrative (/admin/sessions) routes.
 *
 * Security & Contract Integrity:
 * - Never renders refresh tokens or session secrets.
 * - Never pretends stateless Auth0 browser logout revokes backend sessions.
 * - Gracefully documents missing backend session endpoints when 404/501 is returned.
 */
export function SessionManagementView({ mode }: SessionManagementViewProps) {
  const { notifySuccess, notifyError } = useNotifications();
  const isAdminMode = mode === 'admin';

  const [sessions, setSessions] = useState<ApplicationSessionDto[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'EXPIRED' | 'REVOKED'>('ALL');
  const [userIdFilter, setUserIdFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [missingContract, setMissingContract] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [sessionToRevoke, setSessionToRevoke] = useState<ApplicationSessionDto | null>(null);
  const [confirmRevokeOthers, setConfirmRevokeOthers] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  useEffect(() => {
    if (!isAdminMode || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const initialUserId = params.get('userId');
    if (initialUserId) {
      setUserIdFilter(initialUserId);
    }
  }, [isAdminMode]);

  const loadSessions = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      setMissingContract(false);

      try {
        const res = isAdminMode
          ? await apiClient.getAdminSessions(
              {
                page: 1,
                limit: 50,
                search: search.trim() || undefined,
                status: statusFilter === 'ALL' ? undefined : statusFilter,
                userId: userIdFilter.trim() || undefined,
              },
              signal,
            )
          : await apiClient.getMySessions(signal);

        if (signal?.aborted) return;

        const payload = res.data;
        const list = Array.isArray(payload) ? payload : payload.items ?? payload.data ?? [];
        setSessions(list);
      } catch (err) {
        if (signal?.aborted) return;
        if (isBackendApiError(err) && err.isNotFound) {
          setMissingContract(true);
          setSessions([]);
        } else {
          setError(
            isBackendApiError(err) ? err.message : 'Unable to fetch backend session records.',
          );
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [isAdminMode, search, statusFilter, userIdFilter],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadSessions(controller.signal);
    return () => controller.abort();
  }, [loadSessions]);

  const filteredSessions = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return sessions.filter((session) => {
      if (statusFilter !== 'ALL' && session.status !== statusFilter) return false;
      if (userIdFilter.trim() && session.userId !== userIdFilter.trim()) return false;
      if (!needle) return true;
      return (
        session.id.toLowerCase().includes(needle) ||
        (session.userEmail ?? '').toLowerCase().includes(needle) ||
        (session.browser ?? '').toLowerCase().includes(needle) ||
        (session.device ?? '').toLowerCase().includes(needle)
      );
    });
  }, [search, sessions, statusFilter, userIdFilter]);

  const handleRevokeSession = async () => {
    if (!sessionToRevoke) return;
    setActionBusy(true);
    try {
      if (isAdminMode) {
        await apiClient.revokeAdminSession(sessionToRevoke.id);
      } else {
        await apiClient.revokeMySession(sessionToRevoke.id);
      }
      notifySuccess('Session revoked', `Session ${sessionToRevoke.id} has been invalidated.`);
      setSessionToRevoke(null);
      await loadSessions();
    } catch (err) {
      notifyError('Session revocation failed', isBackendApiError(err) ? err.message : undefined);
    } finally {
      setActionBusy(false);
    }
  };

  const handleRevokeOtherSessions = async () => {
    setActionBusy(true);
    try {
      await apiClient.revokeOtherMySessions();
      notifySuccess('Other sessions revoked', 'All other application sessions were invalidated.');
      setConfirmRevokeOthers(false);
      await loadSessions();
    } catch (err) {
      notifyError('Revoke others failed', isBackendApiError(err) ? err.message : undefined);
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <Laptop className="mt-0.5 h-5 w-5 text-blue-600 dark:text-blue-400" />
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {isAdminMode ? 'Fleet Session Governance' : 'Active Application Sessions'}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {isAdminMode
                ? 'Inspect and revoke backend-managed application sessions across users.'
                : 'Review active devices linked to your backend application sessions and revoke unrecognized entries.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {!isAdminMode && sessions.some((s) => !s.isCurrentSession) && (
            <button
              type="button"
              onClick={() => setConfirmRevokeOthers(true)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium ${BUTTON_VARIANTS.danger}`}
            >
              <LogOut className="h-4 w-4" />
              Revoke All Other Sessions
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadSessions()}
            disabled={loading}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium disabled:opacity-60 ${BUTTON_VARIANTS.outline}`}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Session Security Distinction Callout */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs leading-relaxed text-blue-950 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-100">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
        <div className="space-y-1">
          <p className="font-semibold">
            Application Sessions vs. Auth0 Identity Provider SSO Sessions
          </p>
          <p className="opacity-90">
            `@auth0/auth0-react` holds access tokens in memory (`cacheLocation="memory"`), while
            Auth0 manages the identity provider SSO cookie in the Auth0 tenant domain. Signing out of
            this Astro client ends your local in-memory token and triggers Auth0 logout, whereas
            revoking cross-device backend sessions requires a backend session ledger and server-side
            revocation enforcement.
          </p>
        </div>
      </div>

      {/* Filters (Admin or Active List) */}
      {!missingContract && (
        <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search device, browser, email, ID..."
              aria-label="Search sessions"
              className={`${INPUT_BASE_CLASSES} pl-9`}
            />
          </div>

          <select
            aria-label="Filter by session status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className={INPUT_BASE_CLASSES}
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="EXPIRED">Expired</option>
            <option value="REVOKED">Revoked</option>
          </select>

          {isAdminMode && (
            <input
              type="text"
              value={userIdFilter}
              onChange={(e) => setUserIdFilter(e.target.value)}
              placeholder="Filter by User UUID..."
              aria-label="Filter by user ID"
              className={`${INPUT_BASE_CLASSES} font-mono`}
            />
          )}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Missing Backend Session Contract State */}
      {missingContract ? (
        <div className="rounded-2xl border border-amber-200 bg-white p-6 shadow-sm dark:border-amber-900/60 dark:bg-slate-900">
          <div className="flex items-start gap-3">
            <Shield className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="space-y-3 text-sm">
              <div>
                <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  HTTP 404/501 · Backend Contract Pending
                </span>
                <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                  Backend Session Management API Not Yet Implemented
                </h3>
                <p className="mt-1 text-slate-600 dark:text-slate-400">
                  The connected backend service currently authenticates requests statelessly via
                  Auth0 JWT verification + Redis RBAC caching and does not expose persisted session
                  endpoints yet. Real sessions are never fabricated on the frontend.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs dark:border-slate-800 dark:bg-slate-950/60">
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  Expected Backend API Contracts:
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-4 font-mono text-slate-600 dark:text-slate-400">
                  {isAdminMode ? (
                    <>
                      <li>GET /api/v1/admin/sessions (filter: userId, status, search)</li>
                      <li>DELETE /api/v1/admin/sessions/:sessionId</li>
                    </>
                  ) : (
                    <>
                      <li>GET /api/v1/users/me/sessions</li>
                      <li>DELETE /api/v1/users/me/sessions/:sessionId</li>
                      <li>DELETE /api/v1/users/me/sessions/others</li>
                    </>
                  )}
                </ul>
              </div>

              <div className="flex flex-wrap gap-2">
                <a
                  href={isAdminMode ? APP_ROUTES.ADMIN : APP_ROUTES.ACCOUNT_SECURITY}
                  className={`inline-flex items-center rounded-lg px-3.5 py-2 text-xs font-medium ${BUTTON_VARIANTS.outline}`}
                >
                  {isAdminMode ? 'Back to Admin Overview' : 'Back to Security Dashboard'}
                </a>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                  <th className="px-4 py-3 font-semibold">Device / Browser</th>
                  {isAdminMode && <th className="px-4 py-3 font-semibold">User</th>}
                  <th className="px-4 py-3 font-semibold">Network IP</th>
                  <th className="px-4 py-3 font-semibold">Timeline</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td colSpan={isAdminMode ? 6 : 5} className="px-4 py-10 text-center text-sm text-slate-500">
                      Loading sessions...
                    </td>
                  </tr>
                ) : filteredSessions.length === 0 ? (
                  <tr>
                    <td colSpan={isAdminMode ? 6 : 5} className="px-4 py-10 text-center text-sm text-slate-500">
                      No sessions found matching your filters.
                    </td>
                  </tr>
                ) : (
                  filteredSessions.map((session) => (
                    <tr key={session.id} className="text-xs sm:text-sm">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900 dark:text-white">
                          {session.device || session.os || 'Browser Session'}
                          {session.isCurrentSession && (
                            <span className="ml-1.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                              Current
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {session.browser || 'Unknown browser'}
                        </p>
                      </td>
                      {isAdminMode && (
                        <td className="px-4 py-3 font-mono text-xs text-slate-700 dark:text-slate-300">
                          {session.userEmail || session.userId}
                        </td>
                      )}
                      <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Globe className="h-3.5 w-3.5" />
                          {session.ipAddress ?? 'Redacted / Unavailable'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                        <p>Created: {formatDateTime(session.createdAt)}</p>
                        <p>Active: {formatDateTime(session.lastActivityAt)}</p>
                        <p>Expires: {formatDateTime(session.expiresAt)}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            session.status === 'ACTIVE'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : session.status === 'EXPIRED'
                                ? 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                                : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                          }`}
                        >
                          {session.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {session.status === 'ACTIVE' && (
                          <button
                            type="button"
                            onClick={() => setSessionToRevoke(session)}
                            aria-label={`Revoke session ${session.id}`}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(sessionToRevoke)}
        title="Revoke Application Session"
        description={`Invalidate session ${sessionToRevoke?.id ?? ''}? That client session will need to re-authenticate.`}
        confirmLabel="Revoke Session"
        variant="danger"
        busy={actionBusy}
        onConfirm={() => void handleRevokeSession()}
        onCancel={() => setSessionToRevoke(null)}
      />

      <ConfirmDialog
        open={confirmRevokeOthers}
        title="Revoke All Other Sessions"
        description="Invalidate every other backend session owned by your account except this active session?"
        confirmLabel="Revoke Others"
        variant="danger"
        busy={actionBusy}
        onConfirm={() => void handleRevokeOtherSessions()}
        onCancel={() => setConfirmRevokeOthers(false)}
      />
    </div>
  );
}
