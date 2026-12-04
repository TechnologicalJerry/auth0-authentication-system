import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, KeyRound, RefreshCw, Search, Shield } from 'lucide-react';
import { ConfirmDialog } from '@/features/administration/components/shared/ConfirmDialog';
import { PERMISSION_METADATA } from '@/features/authorization/constants/permissions.constants';
import { useAuthorization } from '@/features/authorization/hooks/useAuthorization';
import { useNotifications } from '@/features/notifications/hooks/useNotifications';
import { PERMISSIONS, type PermissionName } from '@/lib/constants/permissions';
import { APP_ROUTES } from '@/lib/constants/routes';
import { BUTTON_VARIANTS, INPUT_BASE_CLASSES } from '@/lib/utils/ui-classes';
import { apiClient } from '@/services/api/api-client';
import { isBackendApiError } from '@/services/api/api-error';
import type { BackendPermissionDto, BackendRoleDto } from '@/services/api/api-types';

function roleHasPermission(role: BackendRoleDto, permName: string): boolean {
  if (!role.permissions) return false;
  return role.permissions.some((item) =>
    typeof item === 'string' ? item === permName : item.name === permName,
  );
}

/**
 * Full Permission Catalog & Interactive Role-to-Permission Matrix console.
 */
export function AdminPermissionsManager() {
  const { hasPermission } = useAuthorization();
  const { notifySuccess, notifyError } = useNotifications();
  const canManagePermissions = hasPermission(PERMISSIONS.PERMISSIONS_MANAGE);
  const canReadRoles = hasPermission(PERMISSIONS.ROLES_READ);

  const [permissions, setPermissions] = useState<BackendPermissionDto[]>([]);
  const [roles, setRoles] = useState<BackendRoleDto[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [pendingToggle, setPendingToggle] = useState<{
    role: BackendRoleDto;
    permission: BackendPermissionDto;
    willAssign: boolean;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const loadMatrix = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const [permsRes, rolesRes] = await Promise.all([
          apiClient.getPermissions({ page: 1, limit: 200 }, signal),
          canReadRoles ? apiClient.getRoles({ page: 1, limit: 100 }, signal) : Promise.resolve(null),
        ]);
        if (signal?.aborted) return;

        const permList = Array.isArray(permsRes.data)
          ? permsRes.data
          : permsRes.data.items ?? permsRes.data.data ?? [];
        setPermissions(permList);

        if (rolesRes) {
          const roleList = Array.isArray(rolesRes.data)
            ? rolesRes.data
            : rolesRes.data.items ?? rolesRes.data.data ?? [];
          setRoles(roleList);
        }
      } catch (err) {
        if (signal?.aborted) return;
        setError(
          isBackendApiError(err) ? err.message : 'Unable to fetch backend permissions catalog.',
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [canReadRoles],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadMatrix(controller.signal);
    return () => controller.abort();
  }, [loadMatrix]);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    for (const perm of permissions) {
      const meta = PERMISSION_METADATA[perm.name as PermissionName];
      set.add(meta?.category ?? perm.resource ?? 'Other');
    }
    return Array.from(set);
  }, [permissions]);

  const filteredPermissions = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return permissions.filter((perm) => {
      const meta = PERMISSION_METADATA[perm.name as PermissionName];
      const category = meta?.category ?? perm.resource ?? 'Other';
      if (categoryFilter !== 'All' && category !== categoryFilter) {
        return false;
      }
      if (!needle) return true;
      const desc = (perm.description || meta?.description || '').toLowerCase();
      return perm.name.toLowerCase().includes(needle) || desc.includes(needle);
    });
  }, [categoryFilter, permissions, search]);

  const confirmMatrixToggle = async () => {
    if (!pendingToggle) return;
    const { role, permission, willAssign } = pendingToggle;

    const currentNames = new Set(
      (role.permissions ?? []).map((p) => (typeof p === 'string' ? p : p.name)),
    );
    if (willAssign) {
      currentNames.add(permission.name);
    } else {
      currentNames.delete(permission.name);
    }

    const nextIds = permissions
      .filter((p) => currentNames.has(p.name))
      .map((p) => p.id);

    setBusy(true);
    try {
      await apiClient.updateRolePermissions(role.id, { permissionIds: nextIds });
      notifySuccess(
        willAssign ? 'Permission granted' : 'Permission removed',
        `${permission.name} ${willAssign ? 'assigned to' : 'removed from'} ${role.name}.`,
      );
      setPendingToggle(null);
      await loadMatrix();
    } catch (err) {
      notifyError('Permission toggle failed', isBackendApiError(err) ? err.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <KeyRound className="mt-0.5 h-5 w-5 text-blue-600 dark:text-blue-400" />
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Permissions Matrix & Governance
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Synchronized from <code className="font-mono text-xs">GET /api/v1/permissions</code>.
              Effective user permissions can also be inspected per user in{' '}
              <a
                href={APP_ROUTES.ADMIN_USERS}
                className="font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                Users Directory
              </a>
              .
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadMatrix()}
          disabled={loading}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium disabled:opacity-60 ${BUTTON_VARIANTS.outline}`}
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by permission key or description..."
            aria-label="Search permissions"
            className={`${INPUT_BASE_CLASSES} pl-9`}
          />
        </div>
        <select
          aria-label="Filter by permission category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className={INPUT_BASE_CLASSES}
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              Category: {cat}
            </option>
          ))}
        </select>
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

      {/* Role-to-Permission Interactive Matrix */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                <th className="px-4 py-3 font-semibold">Permission & Description</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                {roles.map((role) => (
                  <th key={role.id} className="px-3 py-3 text-center font-mono text-[11px] font-semibold">
                    <span className="inline-flex items-center gap-1">
                      <Shield className="h-3 w-3 text-blue-500" />
                      {role.name}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={2 + roles.length} className="px-4 py-10 text-center text-sm text-slate-500">
                    Loading backend permissions matrix...
                  </td>
                </tr>
              ) : filteredPermissions.length === 0 ? (
                <tr>
                  <td colSpan={2 + roles.length} className="px-4 py-10 text-center text-sm text-slate-500">
                    No matching permissions found.
                  </td>
                </tr>
              ) : (
                filteredPermissions.map((perm) => {
                  const meta = PERMISSION_METADATA[perm.name as PermissionName];
                  return (
                    <tr key={perm.id} className="text-xs sm:text-sm">
                      <td className="px-4 py-3">
                        <code className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                          {perm.name}
                        </code>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {perm.description || meta?.description || 'Canonical backend permission'}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                        {meta?.category ?? perm.resource ?? '—'}
                      </td>
                      {roles.map((role) => {
                        const assigned = roleHasPermission(role, perm.name) || role.name === 'SUPER_ADMIN';
                        const lockedWildcard = role.name === 'SUPER_ADMIN';
                        return (
                          <td key={`${perm.id}-${role.id}`} className="px-3 py-3 text-center">
                            {canManagePermissions && !lockedWildcard ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingToggle({
                                    role,
                                    permission: perm,
                                    willAssign: !assigned,
                                  })
                                }
                                aria-label={`${assigned ? 'Remove' : 'Assign'} ${perm.name} on ${role.name}`}
                                className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-colors ${
                                  assigned
                                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                    : 'border-slate-200 bg-slate-50 text-slate-400 hover:border-blue-300 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800'
                                }`}
                              >
                                {assigned ? <Check className="h-4 w-4" /> : '—'}
                              </button>
                            ) : (
                              <span
                                title={lockedWildcard ? 'SUPER_ADMIN holds implicit wildcard (*)' : undefined}
                                className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ${
                                  assigned
                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                                    : 'text-slate-400'
                                }`}
                              >
                                {assigned ? <Check className="h-4 w-4" /> : '—'}
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingToggle)}
        title={pendingToggle?.willAssign ? 'Assign Permission to Role' : 'Remove Permission from Role'}
        description={
          pendingToggle
            ? `${pendingToggle.willAssign ? 'Assign' : 'Remove'} "${pendingToggle.permission.name}" on role ${pendingToggle.role.name}?`
            : ''
        }
        confirmLabel={pendingToggle?.willAssign ? 'Assign Permission' : 'Remove Permission'}
        variant={pendingToggle?.willAssign ? 'primary' : 'danger'}
        busy={busy}
        onConfirm={() => void confirmMatrixToggle()}
        onCancel={() => setPendingToggle(null)}
      />
    </div>
  );
}
