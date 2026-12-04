import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Fingerprint,
  Globe,
  Lock,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  BarBreakdownChart,
  type BreakdownDatum,
} from '@/features/administration/components/shared/BarBreakdownChart';
import { StatMetricCard } from '@/features/administration/components/shared/StatMetricCard';
import { useAuthorization } from '@/features/authorization/hooks/useAuthorization';
import { PERMISSIONS } from '@/lib/constants/permissions';
import { BUTTON_VARIANTS } from '@/lib/utils/ui-classes';
import { apiClient } from '@/services/api/api-client';
import { isBackendApiError } from '@/services/api/api-error';
import type {
  AdminRoleStatisticsDto,
  AdminUserStatisticsDto,
  AuditLogDto,
} from '@/services/api/api-types';

type AnalyticsWindow = '7d' | '30d' | '90d';

/**
 * API-driven Authentication & User Growth Analytics dashboard.
 * Uses only live backend endpoints and marks unsupported Auth0-only telemetry honestly.
 */
export function AuthAnalyticsDashboard() {
  const { hasPermission } = useAuthorization();
  const canReadAudit = hasPermission(PERMISSIONS.AUDIT_LOGS_READ);

  const [windowDays, setWindowDays] = useState<AnalyticsWindow>('30d');
  const [userStats, setUserStats] = useState<AdminUserStatisticsDto | null>(null);
  const [roleStats, setRoleStats] = useState<AdminRoleStatisticsDto | null>(null);
  const [auditSample, setAuditSample] = useState<AuditLogDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(
    async (selectedWindow: AnalyticsWindow, signal?: AbortSignal) => {
      setLoading(true);
      setError(null);

      const days = selectedWindow === '7d' ? 7 : selectedWindow === '30d' ? 30 : 90;
      const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

      try {
        const [uRes, rRes, aRes] = await Promise.allSettled([
          apiClient.getAdminUserStatistics(signal),
          apiClient.getAdminRoleStatistics(signal),
          canReadAudit
            ? apiClient.getAuditLogs({ page: 1, limit: 100, startDate }, signal)
            : Promise.resolve(null),
        ]);
        if (signal?.aborted) return;

        if (uRes.status === 'fulfilled') setUserStats(uRes.value.data);
        if (rRes.status === 'fulfilled') setRoleStats(rRes.value.data);
        if (aRes.status === 'fulfilled' && aRes.value) {
          const payload = aRes.value.data;
          setAuditSample(Array.isArray(payload) ? payload : payload.items ?? payload.data ?? []);
        } else {
          setAuditSample([]);
        }

        if (uRes.status === 'rejected' && rRes.status === 'rejected') {
          const reason = uRes.reason;
          setError(
            isBackendApiError(reason) ? reason.message : 'Unable to fetch backend analytics.',
          );
        }
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [canReadAudit],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadAnalytics(windowDays, controller.signal);
    return () => controller.abort();
  }, [loadAnalytics, windowDays]);

  const auditOutcomeData = useMemo<BreakdownDatum[]>(() => {
    if (auditSample.length === 0) return [];
    const successCount = auditSample.filter((item) => item.status === 'SUCCESS').length;
    const failureCount = auditSample.filter((item) => item.status === 'FAILURE').length;
    return [
      { key: 'success', label: 'Successful Operations', value: successCount, tone: 'success' },
      { key: 'failure', label: 'Failed / Denied Operations', value: failureCount, tone: 'danger' },
    ];
  }, [auditSample]);

  const auditDailyTrendData = useMemo<BreakdownDatum[]>(() => {
    if (auditSample.length === 0) return [];
    const byDay = new Map<string, number>();
    for (const item of auditSample) {
      const dateKey = new Date(item.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
      byDay.set(dateKey, (byDay.get(dateKey) ?? 0) + 1);
    }
    return Array.from(byDay.entries())
      .slice(-10)
      .map(([day, count]) => ({
        key: day,
        label: day,
        value: count,
        tone: 'primary',
      }));
  }, [auditSample]);

  const userDistributionData = useMemo<BreakdownDatum[]>(() => {
    if (!userStats) return [];
    return [
      { key: 'total', label: 'Total Registered Users', value: userStats.totalUsers, tone: 'primary' },
      {
        key: 'recent',
        label: 'Recent Signups (Last 30 Days)',
        value: userStats.recentRegistrations30Days,
        tone: 'success',
      },
      {
        key: 'verified',
        label: 'Verified Email Accounts',
        value: userStats.verifiedEmailUsers,
        tone: 'success',
      },
      {
        key: 'unverified',
        label: 'Pending Email Verification',
        value: userStats.unverifiedEmailUsers,
        tone: 'warning',
      },
      { key: 'blocked', label: 'Suspended / Blocked', value: userStats.blockedUsers, tone: 'danger' },
    ];
  }, [userStats]);

  const roleBreakdownData = useMemo<BreakdownDatum[]>(() => {
    if (!roleStats?.roleDistribution) return [];
    return roleStats.roleDistribution.map((entry) => ({
      key: entry.roleId,
      label: entry.roleName,
      value: entry.userCount,
      secondaryLabel: `${entry.permissionCount} permissions`,
      tone: entry.isSystem ? 'primary' : 'neutral',
    }));
  }, [roleStats]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <BarChart3 className="mt-0.5 h-5 w-5 text-blue-600 dark:text-blue-400" />
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Authentication & Directory Analytics
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Visualizations rendered strictly from live backend statistics endpoints and sampled audit trails.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Analytics date window"
            className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950"
          >
            {(['7d', '30d', '90d'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setWindowDays(option)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  windowDays === option
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {option === '7d' ? '7 Days' : option === '30d' ? '30 Days' : '90 Days'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void loadAnalytics(windowDays)}
            disabled={loading}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium disabled:opacity-60 ${BUTTON_VARIANTS.outline}`}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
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

      {/* Primary Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <BarBreakdownChart
          title="User Lifecycle & Verification Metrics"
          description="Live counts aggregated by /api/v1/admin/users/statistics."
          data={userDistributionData}
          loading={loading}
        />
        <BarBreakdownChart
          title="RBAC Role Distribution"
          description="User and permission allocation across configured roles."
          data={roleBreakdownData}
          loading={loading}
        />
        <BarBreakdownChart
          title={`Success vs Failure Events (${windowDays}, sampled up to 100)`}
          description={
            canReadAudit
              ? 'Aggregated from recorded GET /api/v1/audit-logs events.'
              : 'Requires audit-logs:read permission.'
          }
          data={auditOutcomeData}
          loading={loading}
        />
        <BarBreakdownChart
          title={`Recorded Activity by Date (${windowDays})`}
          description="Daily audit volume observed inside the selected window."
          data={auditDailyTrendData}
          loading={loading}
        />
      </div>

      {/* Explicit Auth0-Only Telemetry Boundaries */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatMetricCard
          label="MFA Adoption Rate"
          value="Contract Pending"
          subtitle="Requires backend Auth0 Management API aggregation or Log Stream ingestion."
          icon={ShieldCheck}
          unavailable
        />
        <StatMetricCard
          label="Passkey Adoption"
          value="Contract Pending"
          subtitle="Requires Auth0 WebAuthn enrollment telemetry endpoint."
          icon={Fingerprint}
          unavailable
        />
        <StatMetricCard
          label="Social Login Usage"
          value="Contract Pending"
          subtitle="Requires backend provider identity breakdown endpoint."
          icon={Globe}
          unavailable
        />
        <StatMetricCard
          label="Active Session Trends"
          value="Contract Pending"
          subtitle="Stateless JWT backends do not track historical concurrent session trends."
          icon={Lock}
          unavailable
        />
      </div>
    </div>
  );
}
