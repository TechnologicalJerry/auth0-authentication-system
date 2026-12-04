import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Fingerprint,
  KeyRound,
  Lock,
  RefreshCw,
  Server,
  Shield,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  BarBreakdownChart,
  type BreakdownDatum,
} from '@/features/administration/components/shared/BarBreakdownChart';
import { StatMetricCard } from '@/features/administration/components/shared/StatMetricCard';
import { useAuthorization } from '@/features/authorization/hooks/useAuthorization';
import { PERMISSIONS } from '@/lib/constants/permissions';
import { APP_ROUTES } from '@/lib/constants/routes';
import { formatDateTime } from '@/lib/utils/format';
import { BUTTON_VARIANTS } from '@/lib/utils/ui-classes';
import { apiClient } from '@/services/api/api-client';
import { isBackendApiError } from '@/services/api/api-error';
import type {
  AdminDashboardSummaryDto,
  AdminRoleStatisticsDto,
  AdminUserStatisticsDto,
  AuditLogDto,
  BackendAuthStatusDto,
} from '@/services/api/api-types';

type DateRangeKey = '24h' | '7d' | '30d';

function getStartDateForRange(range: DateRangeKey): string {
  const now = Date.now();
  const offsetHours = range === '24h' ? 24 : range === '7d' ? 24 * 7 : 24 * 30;
  return new Date(now - offsetHours * 60 * 60 * 1000).toISOString();
}

/**
 * Full Phase 5 Administration Dashboard powered strictly by live backend APIs.
 * Never fabricates statistics or masks missing Auth0/backend telemetry contracts.
 */
export function AdminOverview() {
  const { hasPermission } = useAuthorization();
  const canReadAuditLogs = hasPermission(PERMISSIONS.AUDIT_LOGS_READ);

  const [range, setRange] = useState<DateRangeKey>('7d');
  const [dashboard, setDashboard] = useState<AdminDashboardSummaryDto | null>(null);
  const [userStats, setUserStats] = useState<AdminUserStatisticsDto | null>(null);
  const [roleStats, setRoleStats] = useState<AdminRoleStatisticsDto | null>(null);
  const [authStatus, setAuthStatus] = useState<BackendAuthStatusDto | null>(null);
  const [recentAuditLogs, setRecentAuditLogs] = useState<AuditLogDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAllMetrics = useCallback(
    async (selectedRange: DateRangeKey, signal?: AbortSignal) => {
      setLoading(true);
      setError(null);

      const startDate = getStartDateForRange(selectedRange);
      const endDate = new Date().toISOString();

      try {
        const [dashRes, userStatsRes, roleStatsRes, statusRes, auditRes] = await Promise.allSettled([
          apiClient.getAdminDashboard(signal),
          apiClient.getAdminUserStatistics(signal),
          apiClient.getAdminRoleStatistics(signal),
          apiClient.getAuthStatus(signal),
          canReadAuditLogs
            ? apiClient.getAuditLogs({ page: 1, limit: 10, startDate, endDate }, signal)
            : Promise.resolve(null),
        ]);

        if (signal?.aborted) return;

        if (dashRes.status === 'fulfilled') setDashboard(dashRes.value.data);
        if (userStatsRes.status === 'fulfilled') setUserStats(userStatsRes.value.data);
        if (roleStatsRes.status === 'fulfilled') setRoleStats(roleStatsRes.value.data);
        if (statusRes.status === 'fulfilled') setAuthStatus(statusRes.value.data);

        if (auditRes.status === 'fulfilled' && auditRes.value) {
          const payload = auditRes.value.data;
          const items = Array.isArray(payload) ? payload : payload.items ?? payload.data ?? [];
          setRecentAuditLogs(items);
        } else {
          setRecentAuditLogs([]);
        }

        if (
          dashRes.status === 'rejected' &&
          userStatsRes.status === 'rejected' &&
          roleStatsRes.status === 'rejected'
        ) {
          const reason = dashRes.reason;
          setError(
            isBackendApiError(reason)
              ? reason.message
              : 'Unable to retrieve administrative dashboard metrics from backend.',
          );
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [canReadAuditLogs],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadAllMetrics(range, controller.signal);
    return () => controller.abort();
  }, [loadAllMetrics, range]);

  const totalUsers = userStats?.totalUsers ?? dashboard?.overview?.totalUsers ?? dashboard?.users?.total;
  const activeUsers =
    userStats?.activeUsers ?? dashboard?.overview?.activeUsers ?? dashboard?.users?.active;
  const recentRegistrations = userStats?.recentRegistrations30Days ?? dashboard?.usersRecent;
  const verifiedUsers = userStats?.verifiedEmailUsers;
  const totalRoles =
    roleStats?.totalRoles ?? dashboard?.overview?.totalRoles ?? dashboard?.roles?.total;
  const totalPermissions =
    dashboard?.overview?.totalPermissions ?? dashboard?.permissions?.total;

  const roleChartData = useMemo<BreakdownDatum[]>(() => {
    if (roleStats?.roleDistribution && roleStats.roleDistribution.length > 0) {
      return roleStats.roleDistribution.map((entry) => ({
        key: entry.roleId,
        label: entry.roleName,
        value: entry.userCount,
        secondaryLabel: `${entry.permissionCount} perms`,
        tone: entry.isSystem ? 'primary' : 'success',
      }));
    }
    if (userStats?.usersByRole && userStats.usersByRole.length > 0) {
      return userStats.usersByRole.map((entry) => ({
        key: entry.roleName,
        label: entry.roleName,
        value: entry.count,
        tone: 'primary',
      }));
    }
    return [];
  }, [roleStats, userStats]);

  const accountHealthData = useMemo<BreakdownDatum[]>(() => {
    if (!userStats) return [];
    return [
      { key: 'active', label: 'Active Users', value: userStats.activeUsers, tone: 'success' },
      {
        key: 'verified',
        label: 'Verified Email',
        value: userStats.verifiedEmailUsers,
        tone: 'primary',
      },
      {
        key: 'unverified',
        label: 'Unverified Email',
        value: userStats.unverifiedEmailUsers,
        tone: 'warning',
      },
      { key: 'blocked', label: 'Blocked / Suspended', value: userStats.blockedUsers, tone: 'danger' },
      { key: 'inactive', label: 'Inactive', value: userStats.inactiveUsers, tone: 'neutral' },
    ];
  }, [userStats]);

  const recentFailures = useMemo(
    () => recentAuditLogs.filter((entry) => entry.status === 'FAILURE'),
    [recentAuditLogs],
  );

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
            Live Backend Governance Telemetry
          </span>
          <h2 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
            Administration Overview
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Synchronized from <code className="font-mono text-xs">/admin/dashboard</code>,{' '}
            <code className="font-mono text-xs">/admin/users/statistics</code>, and{' '}
            <code className="font-mono text-xs">/admin/roles/statistics</code>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Recent audit activity date range"
            className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950"
          >
            {(['24h', '7d', '30d'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setRange(option)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  range === option
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {option === '24h' ? 'Last 24h' : option === '7d' ? 'Last 7d' : 'Last 30d'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void loadAllMetrics(range)}
            disabled={loading}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium disabled:opacity-60 ${BUTTON_VARIANTS.primary}`}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Backend Metrics Unavailable</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatMetricCard
          label="Total Users"
          value={totalUsers ?? (loading ? '...' : '—')}
          subtitle={`Active: ${activeUsers ?? '—'} · Blocked: ${userStats?.blockedUsers ?? dashboard?.overview?.blockedUsers ?? '—'}`}
          icon={Users}
        />
        <StatMetricCard
          label="New Registrations (30d)"
          value={recentRegistrations ?? (loading ? '...' : '—')}
          subtitle="Users provisioned in the last 30 days"
          icon={Activity}
          tone="success"
        />
        <StatMetricCard
          label="Verified Email Users"
          value={verifiedUsers ?? (loading ? '...' : '—')}
          subtitle={`Unverified: ${userStats?.unverifiedEmailUsers ?? '—'}`}
          icon={UserCheck}
          tone="success"
        />
        <StatMetricCard
          label="Roles & Permissions"
          value={`${totalRoles ?? '—'} / ${totalPermissions ?? '—'}`}
          subtitle={`${roleStats?.systemRoles ?? '—'} system roles · ${roleStats?.customRoles ?? '—'} custom`}
          icon={Shield}
        />
      </div>

      {/* Explicit Contract-Aware Telemetry Grid (Never Fakes Missing Stats) */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatMetricCard
          label="Active Backend Sessions"
          value="Contract Unavailable"
          subtitle="Stateless JWT backends do not expose /admin/sessions yet. Auth0 IdP sessions live in Auth0 tenant."
          icon={Lock}
          unavailable
          tone="warning"
        />
        <StatMetricCard
          label="MFA-Enabled Users"
          value="Auth0 Management Required"
          subtitle="Enrollment status resides in Auth0 tenant; not exposed cleanly without backend Management API sync."
          icon={ShieldAlert}
          unavailable
          tone="warning"
        />
        <StatMetricCard
          label="Passkey-Enabled Users"
          value="Auth0 Management Required"
          subtitle="WebAuthn passkey enrollment counters require backend Auth0 Management API aggregation."
          icon={Fingerprint}
          unavailable
          tone="warning"
        />
      </div>

      {/* Data Visualizations */}
      <div className="grid gap-6 lg:grid-cols-2">
        <BarBreakdownChart
          title="Users by RBAC Role"
          description="Authoritative role membership counts synced from backend PostgreSQL tables."
          data={roleChartData}
          loading={loading}
        />
        <BarBreakdownChart
          title="Account & Verification Breakdown"
          description="Live status distribution across active, verified, unverified, and blocked users."
          data={accountHealthData}
          loading={loading}
        />
      </div>

      {/* Recent Audit Activity + System Health */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Recent Audit & Security Events ({range})
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Failures in window: {recentFailures.length} · Total sampled: {recentAuditLogs.length}
              </p>
            </div>
            {canReadAuditLogs && (
              <a
                href={APP_ROUTES.ADMIN_AUDIT_LOGS}
                className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
              >
                Open Full Audit Logs →
              </a>
            )}
          </div>

          {!canReadAuditLogs ? (
            <p className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
              Permission <code className="font-mono">audit-logs:read</code> is required to view audit
              events.
            </p>
          ) : recentAuditLogs.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {loading ? 'Loading audit activity...' : 'No backend audit records found in this window.'}
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-2 pr-3 font-semibold">Action</th>
                    <th className="py-2 pr-3 font-semibold">Resource</th>
                    <th className="py-2 pr-3 font-semibold">Status</th>
                    <th className="py-2 font-semibold">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {recentAuditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2 pr-3 font-mono font-medium text-slate-900 dark:text-white">
                        {log.action}
                      </td>
                      <td className="py-2 pr-3 text-slate-600 dark:text-slate-400">
                        {log.resource}
                      </td>
                      <td className="py-2 pr-3">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            log.status === 'SUCCESS'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                      <td className="py-2 text-slate-500 dark:text-slate-400">
                        {formatDateTime(log.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* System Status & Quick Links */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <Server className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              System Configuration
            </h3>
          </div>
          <dl className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">API Health</dt>
              <dd className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {dashboard?.systemHealth?.status ?? 'Unknown'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400">Auth0 Configured</dt>
              <dd className="font-mono text-slate-900 dark:text-white">
                {authStatus?.configured === undefined ? '—' : authStatus.configured ? 'Yes' : 'No'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Backend Audience</dt>
              <dd className="mt-0.5 truncate font-mono text-[11px] text-slate-700 dark:text-slate-300">
                {authStatus?.audience ?? '—'}
              </dd>
            </div>
          </dl>

          <div className="grid grid-cols-2 gap-2 border-t border-slate-200 pt-4 text-xs dark:border-slate-800">
            <a
              href={APP_ROUTES.ADMIN_USERS}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Users className="h-3.5 w-3.5 text-blue-600" /> Users
            </a>
            <a
              href={APP_ROUTES.ADMIN_ROLES}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Shield className="h-3.5 w-3.5 text-blue-600" /> Roles
            </a>
            <a
              href={APP_ROUTES.ADMIN_PERMISSIONS}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <KeyRound className="h-3.5 w-3.5 text-blue-600" /> Permissions
            </a>
            <a
              href={APP_ROUTES.ADMIN_ANALYTICS}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <BarChart3 className="h-3.5 w-3.5 text-blue-600" /> Analytics
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
