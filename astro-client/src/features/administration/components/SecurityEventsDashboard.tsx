import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Info, RefreshCw, Search, ShieldAlert } from 'lucide-react';
import { formatDateTime } from '@/lib/utils/format';
import { BUTTON_VARIANTS, INPUT_BASE_CLASSES } from '@/lib/utils/ui-classes';
import { apiClient } from '@/services/api/api-client';
import { isBackendApiError } from '@/services/api/api-error';
import type { AuditLogDto } from '@/services/api/api-types';

type SeverityLevel = 'HIGH' | 'MEDIUM' | 'LOW';

function classifySeverity(entry: AuditLogDto): SeverityLevel {
  if (entry.status === 'FAILURE') return 'HIGH';
  const action = entry.action.toUpperCase();
  if (
    action.includes('BLOCK') ||
    action.includes('SUSPEND') ||
    action.includes('DELETE') ||
    action.includes('PERMISSION') ||
    action.includes('ROLE')
  ) {
    return 'MEDIUM';
  }
  return 'LOW';
}

function isSecurityRelevantAction(entry: AuditLogDto): boolean {
  if (entry.status === 'FAILURE') return true;
  const action = entry.action.toUpperCase();
  return (
    action.includes('AUTH') ||
    action.includes('LOGIN') ||
    action.includes('MFA') ||
    action.includes('PASSKEY') ||
    action.includes('BLOCK') ||
    action.includes('STATUS') ||
    action.includes('ROLE') ||
    action.includes('PERMISSION') ||
    action.includes('SESSION')
  );
}

/**
 * Security Events monitoring view backed strictly by real backend audit logs.
 * Explicitly states that automated anomaly/threat detection requires Auth0 Log Streams or backend IDS.
 */
export function SecurityEventsDashboard() {
  const [events, setEvents] = useState<AuditLogDto[]>([]);
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | SeverityLevel>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'FAILURE' | 'SUCCESS'>('ALL');
  const [startDate, setStartDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSecurityFeed = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiClient.getAuditLogs(
          {
            page: 1,
            limit: 50,
            status: statusFilter === 'ALL' ? undefined : statusFilter,
            startDate: startDate ? new Date(`${startDate}T00:00:00.000Z`).toISOString() : undefined,
          },
          signal,
        );
        if (signal?.aborted) return;

        const payload = res.data;
        const rows = Array.isArray(payload) ? payload : payload.items ?? payload.data ?? [];
        setEvents(rows.filter(isSecurityRelevantAction));
      } catch (err) {
        if (signal?.aborted) return;
        setError(
          isBackendApiError(err) ? err.message : 'Unable to fetch backend security events.',
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [startDate, statusFilter],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadSecurityFeed(controller.signal);
    return () => controller.abort();
  }, [loadSecurityFeed]);

  const filteredEvents = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return events.filter((event) => {
      const severity = classifySeverity(event);
      if (severityFilter !== 'ALL' && severity !== severityFilter) return false;
      if (!needle) return true;
      return (
        event.action.toLowerCase().includes(needle) ||
        event.resource.toLowerCase().includes(needle) ||
        (event.actor?.email ?? '').toLowerCase().includes(needle) ||
        (event.ipAddress ?? '').toLowerCase().includes(needle)
      );
    });
  }, [events, search, severityFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 text-rose-600 dark:text-rose-400" />
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Security Events & Policy Monitoring
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Surfaces recorded authentication failures, RBAC mutations, and account status transitions from backend audit streams.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadSecurityFeed()}
          disabled={loading}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium disabled:opacity-60 ${BUTTON_VARIANTS.outline}`}
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Honest Detection Boundary Disclaimer */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-950 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-100">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
        <p>
          <strong>Data Provenance:</strong> Events below reflect genuine backend `audit-logs`
          entries classified cleanly by outcome (`FAILURE` = High, RBAC/Status updates = Medium).
          Automated brute-force blocking, credential-stuffing alerts, and impossible-travel detection
          operate inside Auth0 Attack Protection and tenant Log Streams rather than frontend
          heuristics.
        </p>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search action, actor, IP..."
            aria-label="Search security events"
            className={`${INPUT_BASE_CLASSES} pl-9`}
          />
        </div>

        <select
          aria-label="Filter by severity"
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value as typeof severityFilter)}
          className={INPUT_BASE_CLASSES}
        >
          <option value="ALL">All Severities</option>
          <option value="HIGH">High (Failures / Violations)</option>
          <option value="MEDIUM">Medium (RBAC / Status Changes)</option>
          <option value="LOW">Low (Routine Security Ops)</option>
        </select>

        <select
          aria-label="Filter by outcome"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className={INPUT_BASE_CLASSES}
        >
          <option value="ALL">All Outcomes</option>
          <option value="FAILURE">Failures Only</option>
          <option value="SUCCESS">Success Only</option>
        </select>

        <input
          type="date"
          aria-label="Filter start date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className={INPUT_BASE_CLASSES}
        />
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                <th className="px-4 py-3 font-semibold">Severity</th>
                <th className="px-4 py-3 font-semibold">Event Action</th>
                <th className="px-4 py-3 font-semibold">Actor</th>
                <th className="px-4 py-3 font-semibold">Outcome</th>
                <th className="px-4 py-3 font-semibold">IP Address</th>
                <th className="px-4 py-3 font-semibold">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                    Loading backend security feed...
                  </td>
                </tr>
              ) : filteredEvents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                    No recorded security events matched your criteria.
                  </td>
                </tr>
              ) : (
                filteredEvents.map((event) => {
                  const severity = classifySeverity(event);
                  return (
                    <tr key={event.id} className="text-xs sm:text-sm">
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            severity === 'HIGH'
                              ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                              : severity === 'MEDIUM'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {severity}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900 dark:text-white">
                        {event.action}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                        {event.actor?.email ?? event.actorUserId ?? 'System'}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span
                          className={
                            event.status === 'FAILURE'
                              ? 'font-semibold text-rose-600 dark:text-rose-400'
                              : 'text-emerald-700 dark:text-emerald-300'
                          }
                        >
                          {event.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                        {event.ipAddress ?? '—'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                        {formatDateTime(event.createdAt)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
