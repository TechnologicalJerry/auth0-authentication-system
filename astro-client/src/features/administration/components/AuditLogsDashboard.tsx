import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileText,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { useNotifications } from '@/features/notifications/hooks/useNotifications';
import { formatDateTime } from '@/lib/utils/format';
import { BUTTON_VARIANTS, INPUT_BASE_CLASSES } from '@/lib/utils/ui-classes';
import { apiClient } from '@/services/api/api-client';
import { isBackendApiError } from '@/services/api/api-error';
import type { AuditLogDto, PaginationMeta } from '@/services/api/api-types';

const SENSITIVE_KEY_PATTERN = /(token|secret|password|authorization|cookie|credential)/i;

function sanitizeMetadata(metadata: Record<string, unknown> | null): Record<string, unknown> | null {
  if (!metadata) return null;
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(metadata)) {
    cleaned[key] = SENSITIVE_KEY_PATTERN.test(key) ? '[REDACTED]' : value;
  }
  return cleaned;
}

/**
 * Strictly read-only Audit Log Explorer backed by GET /api/v1/audit-logs.
 * Never allows mutation/deletion or synthesizes audit records.
 */
export function AuditLogsDashboard() {
  const { notifyInfo, notifyError } = useNotifications();

  const [logs, setLogs] = useState<AuditLogDto[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  const [actionSearch, setActionSearch] = useState('');
  const [resourceFilter, setResourceFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | 'SUCCESS' | 'FAILURE'>('');
  const [actorFilter, setActorFilter] = useState('');
  const [startDateInput, setStartDateInput] = useState('');
  const [endDateInput, setEndDateInput] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedLog, setSelectedLog] = useState<AuditLogDto | null>(null);

  const fetchLogs = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);

      try {
        const res = await apiClient.getAuditLogs(
          {
            page,
            limit: 20,
            action: actionSearch.trim() || undefined,
            resource: resourceFilter || undefined,
            status: statusFilter || undefined,
            actorUserId: actorFilter.trim() || undefined,
            startDate: startDateInput ? new Date(`${startDateInput}T00:00:00.000Z`).toISOString() : undefined,
            endDate: endDateInput ? new Date(`${endDateInput}T23:59:59.999Z`).toISOString() : undefined,
          },
          signal,
        );

        if (signal?.aborted) return;

        const payload = res.data;
        if (Array.isArray(payload)) {
          setLogs(payload);
          setPagination({ page: 1, limit: payload.length || 20, total: payload.length, totalPages: 1 });
        } else {
          setLogs(payload.items ?? payload.data ?? []);
          setPagination(payload.pagination);
        }
      } catch (err) {
        if (signal?.aborted) return;
        setError(isBackendApiError(err) ? err.message : 'Unable to fetch backend audit logs.');
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [actionSearch, actorFilter, endDateInput, page, resourceFilter, startDateInput, statusFilter],
  );

  useEffect(() => {
    const controller = new AbortController();
    void fetchLogs(controller.signal);
    return () => controller.abort();
  }, [fetchLogs]);

  const handleExportJson = () => {
    if (logs.length === 0) {
      notifyError('Nothing to export', 'No loaded audit log records match the current filters.');
      return;
    }

    const sanitizedRows = logs.map((row) => ({
      ...row,
      metadata: sanitizeMetadata(row.metadata),
    }));

    const blob = new Blob([JSON.stringify(sanitizedRows, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `audit-logs-page-${pagination.page}.json`;
    link.click();
    URL.revokeObjectURL(url);
    notifyInfo('Export downloaded', `Exported ${logs.length} sanitized audit records.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <FileText className="mt-0.5 h-5 w-5 text-blue-600 dark:text-blue-400" />
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Immutable Audit Trail Explorer
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Read-only trail synced from <code className="font-mono text-xs">GET /api/v1/audit-logs</code> (`audit-logs:read`). Secrets & token fields are automatically redacted.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            disabled={logs.length === 0 || loading}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium disabled:opacity-50 ${BUTTON_VARIANTS.outline}`}
          >
            <Download className="h-4 w-4" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => void fetchLogs()}
            disabled={loading}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium disabled:opacity-60 ${BUTTON_VARIANTS.primary}`}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          void fetchLogs();
        }}
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={actionSearch}
            onChange={(e) => setActionSearch(e.target.value)}
            placeholder="Action (e.g. ROLE_CREATED)"
            aria-label="Filter by audit action"
            className={`${INPUT_BASE_CLASSES} pl-9`}
          />
        </div>

        <select
          aria-label="Filter by resource category"
          value={resourceFilter}
          onChange={(e) => {
            setResourceFilter(e.target.value);
            setPage(1);
          }}
          className={INPUT_BASE_CLASSES}
        >
          <option value="">All Categories</option>
          <option value="auth">Authentication (`auth`)</option>
          <option value="user">Users (`user`)</option>
          <option value="role">Roles (`role`)</option>
          <option value="permission">Permissions (`permission`)</option>
          <option value="session">Sessions (`session`)</option>
        </select>

        <select
          aria-label="Filter by event status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as typeof statusFilter);
            setPage(1);
          }}
          className={INPUT_BASE_CLASSES}
        >
          <option value="">All Outcomes</option>
          <option value="SUCCESS">Success Only</option>
          <option value="FAILURE">Failure Only</option>
        </select>

        <input
          type="date"
          aria-label="Start date"
          value={startDateInput}
          onChange={(e) => {
            setStartDateInput(e.target.value);
            setPage(1);
          }}
          className={INPUT_BASE_CLASSES}
        />

        <input
          type="date"
          aria-label="End date"
          value={endDateInput}
          onChange={(e) => {
            setEndDateInput(e.target.value);
            setPage(1);
          }}
          className={INPUT_BASE_CLASSES}
        />

        <div className="flex gap-2">
          <input
            type="text"
            value={actorFilter}
            onChange={(e) => setActorFilter(e.target.value)}
            placeholder="Actor UUID..."
            aria-label="Filter by actor UUID"
            className={`${INPUT_BASE_CLASSES} font-mono`}
          />
          <button
            type="submit"
            className={`shrink-0 rounded-lg px-3 py-2 text-sm font-medium ${BUTTON_VARIANTS.primary}`}
          >
            Apply
          </button>
        </div>
      </form>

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
                <th className="px-4 py-3 font-semibold">Timestamp</th>
                <th className="px-4 py-3 font-semibold">Action</th>
                <th className="px-4 py-3 font-semibold">Resource</th>
                <th className="px-4 py-3 font-semibold">Actor</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                    Loading backend audit trail...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                    No recorded audit events match the active filters.
                  </td>
                </tr>
              ) : (
                logs.map((entry) => (
                  <tr key={entry.id} className="text-xs sm:text-sm">
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-600 dark:text-slate-400">
                      {formatDateTime(entry.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900 dark:text-white">
                      {entry.action}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                      <span>{entry.resource}</span>
                      {entry.resourceId && (
                        <span className="ml-1 font-mono text-[11px] opacity-75">
                          ({entry.resourceId.slice(0, 8)}...)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                      {entry.actor?.email ?? entry.actorUserId ?? 'System'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          entry.status === 'SUCCESS'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                        }`}
                      >
                        {entry.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedLog(entry)}
                        aria-label={`Inspect audit entry ${entry.id}`}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
          <span>
            Page {pagination.page} of {Math.max(1, pagination.totalPages)} · {pagination.total} records
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-800 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-800 dark:hover:bg-slate-800"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Audit Detail Drawer/Modal */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="presentation"
          onClick={() => setSelectedLog(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="audit-detail-title"
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 id="audit-detail-title" className="text-base font-bold text-slate-900 dark:text-white">
                Audit Event Details
              </h3>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                aria-label="Close audit detail"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Event ID</dt>
                <dd className="font-mono text-slate-900 dark:text-white">{selectedLog.id}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Timestamp</dt>
                <dd className="text-slate-900 dark:text-white">
                  {formatDateTime(selectedLog.createdAt)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Action / Outcome</dt>
                <dd className="font-mono text-slate-900 dark:text-white">
                  {selectedLog.action} ({selectedLog.status})
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Resource</dt>
                <dd className="font-mono text-slate-900 dark:text-white">
                  {selectedLog.resource} {selectedLog.resourceId ? `#${selectedLog.resourceId}` : ''}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Actor</dt>
                <dd className="text-slate-900 dark:text-white">
                  {selectedLog.actor?.email ?? selectedLog.actorUserId ?? 'System'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Client IP</dt>
                <dd className="font-mono text-slate-700 dark:text-slate-300">
                  {selectedLog.ipAddress ?? '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Correlation ID</dt>
                <dd className="font-mono text-slate-700 dark:text-slate-300">
                  {selectedLog.correlationId ?? '—'}
                </dd>
              </div>
            </dl>

            <div className="mt-4">
              <p className="mb-1 text-xs font-semibold text-slate-500">
                Sanitized Metadata Payload
              </p>
              <pre className="max-h-48 overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                {JSON.stringify(sanitizeMetadata(selectedLog.metadata) ?? {}, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
