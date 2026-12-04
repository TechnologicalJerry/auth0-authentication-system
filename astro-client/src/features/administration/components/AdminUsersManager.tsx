import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { z } from 'zod';
import { ConfirmDialog } from '@/features/administration/components/shared/ConfirmDialog';
import { CANONICAL_ROLE_LIST } from '@/features/authorization/constants/roles.constants';
import { useAuthorization } from '@/features/authorization/hooks/useAuthorization';
import { useNotifications } from '@/features/notifications/hooks/useNotifications';
import { PERMISSIONS } from '@/lib/constants/permissions';
import { APP_ROUTES } from '@/lib/constants/routes';
import { formatDateTime } from '@/lib/utils/format';
import { BUTTON_VARIANTS, INPUT_BASE_CLASSES } from '@/lib/utils/ui-classes';
import { apiClient } from '@/services/api/api-client';
import { isBackendApiError } from '@/services/api/api-error';
import type { BackendRoleDto, PaginationMeta } from '@/services/api/api-types';
import type { ApplicationUser } from '@/types/user.types';

const editUserSchema = z.object({
  firstName: z.string().trim().max(100, 'Max 100 characters').optional(),
  lastName: z.string().trim().max(100, 'Max 100 characters').optional(),
  displayName: z.string().trim().max(100, 'Max 100 characters').optional(),
  profilePicture: z
    .string()
    .trim()
    .refine((val) => !val || /^https?:\/\//i.test(val), 'Must be a valid http(s) URL')
    .optional(),
});

type SortField = 'createdAt' | 'email' | 'displayName' | 'lastLoginAt';

interface PendingStatusAction {
  user: ApplicationUser;
  actionType: 'activate' | 'deactivate' | 'block' | 'unblock';
}

interface PendingRoleAction {
  user: ApplicationUser;
  roleId: string;
  roleName: string;
  mode: 'assign' | 'revoke';
}

/**
 * Full User Management console backed by /api/v1/users, /users/:id/status, and /users/:id/roles.
 */
export function AdminUsersManager() {
  const { backendUser: currentUser, hasPermission } = useAuthorization();
  const { notifySuccess, notifyError } = useNotifications();

  const canUpdateUsers = hasPermission(PERMISSIONS.USERS_UPDATE);
  const canAssignRoles = hasPermission(PERMISSIONS.ROLES_ASSIGN);
  const canReadRoles = hasPermission(PERMISSIONS.ROLES_READ);

  const [users, setUsers] = useState<ApplicationUser[]>([]);
  const [rolesCatalog, setRolesCatalog] = useState<BackendRoleDto[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  // Query filters
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'blocked'>('all');
  const [verifiedFilter, setVerifiedFilter] = useState<'all' | 'verified' | 'unverified'>('all');
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Selected user inspection & edit state
  const [selectedUser, setSelectedUser] = useState<ApplicationUser | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [editingUser, setEditingUser] = useState<ApplicationUser | null>(null);
  const [editForm, setEditForm] = useState({
    firstName: '',
    lastName: '',
    displayName: '',
    profilePicture: '',
  });
  const [editError, setEditError] = useState<string | null>(null);
  const [editSubmitting, setEditSubmitting] = useState(false);

  // Role assignment dropdown inside inspector
  const [selectedRoleToAssign, setSelectedRoleToAssign] = useState('');

  // Confirmation dialog states
  const [pendingStatus, setPendingStatus] = useState<PendingStatusAction | null>(null);
  const [pendingRoleAction, setPendingRoleAction] = useState<PendingRoleAction | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const fetchUsers = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);

      const isActiveParam =
        statusFilter === 'active' ? 'true' : statusFilter === 'inactive' ? 'false' : undefined;
      const isBlockedParam = statusFilter === 'blocked' ? 'true' : undefined;

      try {
        const res = await apiClient.getUsers(
          {
            page,
            limit: 10,
            search: appliedSearch || undefined,
            role: roleFilter || undefined,
            isActive: isActiveParam,
            isBlocked: isBlockedParam,
          },
          signal,
        );

        if (signal?.aborted) return;

        const payload = res.data;
        if (Array.isArray(payload)) {
          setUsers(payload);
          setPagination({ page: 1, limit: payload.length || 10, total: payload.length, totalPages: 1 });
        } else {
          setUsers(payload.items ?? payload.data ?? []);
          setPagination(payload.pagination);
        }
      } catch (err) {
        if (signal?.aborted) return;
        const msg = isBackendApiError(err) ? err.message : 'Unable to fetch user directory.';
        setError(msg);
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [appliedSearch, page, roleFilter, statusFilter],
  );

  useEffect(() => {
    const controller = new AbortController();
    void fetchUsers(controller.signal);
    return () => controller.abort();
  }, [fetchUsers]);

  useEffect(() => {
    if (!canReadRoles && !canAssignRoles) return;
    const controller = new AbortController();
    apiClient
      .getRoles({ page: 1, limit: 100 }, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        const list = Array.isArray(res.data) ? res.data : res.data.items ?? res.data.data ?? [];
        setRolesCatalog(list);
      })
      .catch(() => {
        // Fallback gracefully to canonical role labels for filtering; role assignment requires role IDs
      });
    return () => controller.abort();
  }, [canAssignRoles, canReadRoles]);

  const inspectUser = async (userId: string) => {
    setDetailLoading(true);
    try {
      const res = await apiClient.getUserById(userId);
      setSelectedUser(res.data);
    } catch (err) {
      notifyError('Unable to load user details', isBackendApiError(err) ? err.message : undefined);
    } finally {
      setDetailLoading(false);
    }
  };

  const openEditModal = (user: ApplicationUser) => {
    setEditingUser(user);
    setEditForm({
      firstName: user.firstName ?? '',
      lastName: user.lastName ?? '',
      displayName: user.displayName ?? '',
      profilePicture: user.profilePicture ?? '',
    });
    setEditError(null);
  };

  const handleSaveUserEdit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingUser) return;

    const parsed = editUserSchema.safeParse(editForm);
    if (!parsed.success) {
      setEditError(parsed.error.issues[0]?.message ?? 'Invalid input.');
      return;
    }

    setEditSubmitting(true);
    setEditError(null);
    try {
      const res = await apiClient.adminUpdateUser(editingUser.id, {
        firstName: parsed.data.firstName || undefined,
        lastName: parsed.data.lastName || undefined,
        displayName: parsed.data.displayName || undefined,
        profilePicture: parsed.data.profilePicture ?? '',
      });
      notifySuccess('User updated', `Saved profile updates for ${res.data.email}.`);
      setEditingUser(null);
      if (selectedUser?.id === res.data.id) {
        setSelectedUser(res.data);
      }
      await fetchUsers();
    } catch (err) {
      const msg = isBackendApiError(err) ? err.message : 'Unable to save user updates.';
      setEditError(msg);
      notifyError('User update failed', msg);
    } finally {
      setEditSubmitting(false);
    }
  };

  const confirmStatusMutation = async () => {
    if (!pendingStatus) return;
    const { user, actionType } = pendingStatus;

    if (currentUser?.id === user.id) {
      notifyError('Self-administration restricted', 'You cannot suspend or deactivate your own account.');
      setPendingStatus(null);
      return;
    }

    setActionBusy(true);
    try {
      const payload =
        actionType === 'activate'
          ? { isActive: true, isBlocked: false }
          : actionType === 'deactivate'
            ? { isActive: false }
            : actionType === 'block'
              ? { isBlocked: true }
              : { isBlocked: false };

      const res = await apiClient.updateUserStatus(user.id, payload);
      notifySuccess('Account status updated', `${user.email} is now updated.`);
      if (selectedUser?.id === res.data.id) {
        setSelectedUser(res.data);
      }
      setPendingStatus(null);
      await fetchUsers();
    } catch (err) {
      notifyError('Status update failed', isBackendApiError(err) ? err.message : undefined);
    } finally {
      setActionBusy(false);
    }
  };

  const confirmRoleMutation = async () => {
    if (!pendingRoleAction) return;
    const { user, roleId, roleName, mode } = pendingRoleAction;

    setActionBusy(true);
    try {
      if (mode === 'assign') {
        await apiClient.assignUserRole(user.id, roleId);
        notifySuccess('Role assigned', `Assigned ${roleName} to ${user.email}.`);
      } else {
        await apiClient.revokeUserRole(user.id, roleId);
        notifySuccess('Role removed', `Removed ${roleName} from ${user.email}.`);
      }
      setPendingRoleAction(null);
      setSelectedRoleToAssign('');
      await Promise.all([fetchUsers(), inspectUser(user.id)]);
    } catch (err) {
      notifyError('Role update failed', isBackendApiError(err) ? err.message : undefined);
    } finally {
      setActionBusy(false);
    }
  };

  const displayedUsers = useMemo(() => {
    const filtered = users.filter((u) => {
      if (verifiedFilter === 'verified') return u.emailVerified;
      if (verifiedFilter === 'unverified') return !u.emailVerified;
      return true;
    });

    return [...filtered].sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1;
      if (sortField === 'email') return a.email.localeCompare(b.email) * dir;
      if (sortField === 'displayName') {
        return (a.displayName ?? '').localeCompare(b.displayName ?? '') * dir;
      }
      if (sortField === 'lastLoginAt') {
        const aTime = a.lastLoginAt ? new Date(a.lastLoginAt).getTime() : 0;
        const bTime = b.lastLoginAt ? new Date(b.lastLoginAt).getTime() : 0;
        return (aTime - bTime) * dir;
      }
      return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir;
    });
  }, [sortDir, sortField, users, verifiedFilter]);

  const roleFilterOptions = useMemo(() => {
    if (rolesCatalog.length > 0) return rolesCatalog.map((r) => r.name);
    return CANONICAL_ROLE_LIST.map((r) => r.name);
  }, [rolesCatalog]);

  const assignableRoles = useMemo(() => {
    if (!selectedUser) return [];
    const currentRoles = new Set(selectedUser.roles ?? []);
    return rolesCatalog.filter((r) => !currentRoles.has(r.name));
  }, [rolesCatalog, selectedUser]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <Users className="mt-0.5 h-5 w-5 text-blue-600 dark:text-blue-400" />
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              User Directory & RBAC Assignment
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Manage application accounts, activation/suspension status, and RBAC role assignments. Self-suspension is disabled.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void fetchUsers()}
          disabled={loading}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium disabled:opacity-60 ${BUTTON_VARIANTS.outline}`}
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Filters Toolbar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setAppliedSearch(searchInput.trim());
        }}
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search email or name..."
            aria-label="Search users"
            className={`${INPUT_BASE_CLASSES} pl-9`}
          />
        </div>

        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className={INPUT_BASE_CLASSES}
        >
          <option value="">All Roles</option>
          {roleFilterOptions.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by account status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as typeof statusFilter);
            setPage(1);
          }}
          className={INPUT_BASE_CLASSES}
        >
          <option value="all">All Statuses</option>
          <option value="active">Active Only</option>
          <option value="inactive">Inactive Only</option>
          <option value="blocked">Blocked / Suspended</option>
        </select>

        <select
          aria-label="Filter by verification"
          value={verifiedFilter}
          onChange={(e) => setVerifiedFilter(e.target.value as typeof verifiedFilter)}
          className={INPUT_BASE_CLASSES}
        >
          <option value="all">All Emails</option>
          <option value="verified">Email Verified</option>
          <option value="unverified">Email Unverified</option>
        </select>

        <div className="flex gap-2">
          <select
            aria-label="Sort field"
            value={`${sortField}:${sortDir}`}
            onChange={(e) => {
              const [field, dir] = e.target.value.split(':');
              setSortField((field as SortField) || 'createdAt');
              setSortDir(dir === 'asc' ? 'asc' : 'desc');
            }}
            className={INPUT_BASE_CLASSES}
          >
            <option value="createdAt:desc">Newest First</option>
            <option value="createdAt:asc">Oldest First</option>
            <option value="email:asc">Email A–Z</option>
            <option value="displayName:asc">Name A–Z</option>
            <option value="lastLoginAt:desc">Last Login</option>
          </select>
          <button
            type="submit"
            className={`shrink-0 rounded-lg px-3.5 py-2 text-sm font-medium ${BUTTON_VARIANTS.primary}`}
          >
            Go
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

      {/* Main Split Grid: User Table + User Details Inspector */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                  <th className="px-4 py-3 font-semibold">User</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Roles</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-sm text-slate-500">
                      Loading users from backend...
                    </td>
                  </tr>
                ) : displayedUsers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-sm text-slate-500">
                      No users match the selected filters.
                    </td>
                  </tr>
                ) : (
                  displayedUsers.map((user) => {
                    const isSelf = currentUser?.id === user.id;
                    const isSelected = selectedUser?.id === user.id;
                    return (
                      <tr
                        key={user.id}
                        className={`text-xs sm:text-sm ${
                          isSelected ? 'bg-blue-50/50 dark:bg-blue-950/20' : ''
                        }`}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            {user.profilePicture ? (
                              <img
                                src={user.profilePicture}
                                alt=""
                                className="h-8 w-8 rounded-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                {(user.displayName || user.email).slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <p className="font-medium text-slate-900 dark:text-white">
                                {user.displayName ||
                                  [user.firstName, user.lastName].filter(Boolean).join(' ') ||
                                  'Unnamed'}
                                {isSelf && (
                                  <span className="ml-1.5 rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                                    You
                                  </span>
                                )}
                              </p>
                              <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                                {user.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-1">
                            <span
                              className={`inline-flex w-fit rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                user.isBlocked
                                  ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                                  : user.isActive
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                    : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              {user.isBlocked ? 'Blocked' : user.isActive ? 'Active' : 'Inactive'}
                            </span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              {user.emailVerified ? 'Email verified' : 'Unverified'}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {user.roles && user.roles.length > 0 ? (
                              user.roles.map((role) => (
                                <code
                                  key={role}
                                  className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-800 dark:bg-slate-800 dark:text-slate-200"
                                >
                                  {role}
                                </code>
                              ))
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void inspectUser(user.id)}
                              title="Inspect user details"
                              aria-label={`Inspect ${user.email}`}
                              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            {canUpdateUsers && (
                              <button
                                type="button"
                                onClick={() => openEditModal(user)}
                                title="Edit user attributes"
                                aria-label={`Edit ${user.email}`}
                                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-blue-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-400"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                            )}
                            {canUpdateUsers && !isSelf && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingStatus({
                                    user,
                                    actionType: user.isBlocked ? 'unblock' : 'block',
                                  })
                                }
                                title={user.isBlocked ? 'Unblock user' : 'Suspend / Block user'}
                                aria-label={
                                  user.isBlocked ? `Unblock ${user.email}` : `Suspend ${user.email}`
                                }
                                className={`rounded-lg p-1.5 ${
                                  user.isBlocked
                                    ? 'text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50'
                                    : 'text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50'
                                }`}
                              >
                                {user.isBlocked ? (
                                  <UserCheck className="h-4 w-4" />
                                ) : (
                                  <UserX className="h-4 w-4" />
                                )}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
            <span>
              Page {pagination.page} of {Math.max(1, pagination.totalPages)} · {pagination.total} total users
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

        {/* User Details & Role Assignment Inspector */}
        <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {detailLoading ? (
            <p className="py-12 text-center text-sm text-slate-500">Loading user profile...</p>
          ) : !selectedUser ? (
            <div className="py-12 text-center">
              <Shield className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-700" />
              <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                Select a user to inspect details
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                View permissions, registration dates, account status actions, and role bindings.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {selectedUser.displayName || selectedUser.email}
                  </h3>
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    {selectedUser.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedUser(null)}
                  aria-label="Close user inspector"
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <dl className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950/60">
                <div>
                  <dt className="text-slate-500">Internal User ID</dt>
                  <dd className="break-all font-mono text-slate-900 dark:text-slate-200">
                    {selectedUser.id}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Auth0 Subject</dt>
                  <dd className="break-all font-mono text-slate-700 dark:text-slate-300">
                    {selectedUser.auth0UserId}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Registered</dt>
                  <dd className="text-slate-800 dark:text-slate-200">
                    {formatDateTime(selectedUser.createdAt)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Last Login</dt>
                  <dd className="text-slate-800 dark:text-slate-200">
                    {formatDateTime(selectedUser.lastLoginAt)}
                  </dd>
                </div>
              </dl>

              {/* Status Controls */}
              {canUpdateUsers && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Account Status Controls
                  </p>
                  {currentUser?.id === selectedUser.id ? (
                    <p className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                      Self-administration blocked: use another administrator account to change your own activation or suspension state.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setPendingStatus({
                            user: selectedUser,
                            actionType: selectedUser.isActive ? 'deactivate' : 'activate',
                          })
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium ${BUTTON_VARIANTS.outline}`}
                      >
                        {selectedUser.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingStatus({
                            user: selectedUser,
                            actionType: selectedUser.isBlocked ? 'unblock' : 'block',
                          })
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                          selectedUser.isBlocked
                            ? BUTTON_VARIANTS.primary
                            : BUTTON_VARIANTS.danger
                        }`}
                      >
                        {selectedUser.isBlocked ? 'Unblock User' : 'Suspend / Block'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Roles Assignment */}
              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Assigned Roles ({selectedUser.roles?.length ?? 0})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedUser.roles && selectedUser.roles.length > 0 ? (
                    selectedUser.roles.map((roleName) => {
                      const roleRecord = rolesCatalog.find((r) => r.name === roleName);
                      const preventSelfRevoke =
                        currentUser?.id === selectedUser.id && roleName === 'SUPER_ADMIN';
                      return (
                        <span
                          key={roleName}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          {roleName}
                          {canAssignRoles && roleRecord && !preventSelfRevoke && (
                            <button
                              type="button"
                              aria-label={`Remove ${roleName} from ${selectedUser.email}`}
                              onClick={() =>
                                setPendingRoleAction({
                                  user: selectedUser,
                                  roleId: roleRecord.id,
                                  roleName,
                                  mode: 'revoke',
                                })
                              }
                              className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </span>
                      );
                    })
                  ) : (
                    <span className="text-xs text-slate-500">No assigned roles.</span>
                  )}
                </div>

                {canAssignRoles && assignableRoles.length > 0 && (
                  <div className="flex gap-2 pt-1">
                    <select
                      aria-label="Select role to assign"
                      value={selectedRoleToAssign}
                      onChange={(e) => setSelectedRoleToAssign(e.target.value)}
                      className={INPUT_BASE_CLASSES}
                    >
                      <option value="">Select role to assign...</option>
                      {assignableRoles.map((role) => (
                        <option key={role.id} value={role.id}>
                          {role.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!selectedRoleToAssign}
                      onClick={() => {
                        const targetRole = rolesCatalog.find((r) => r.id === selectedRoleToAssign);
                        if (!targetRole) return;
                        setPendingRoleAction({
                          user: selectedUser,
                          roleId: targetRole.id,
                          roleName: targetRole.name,
                          mode: 'assign',
                        });
                      }}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-2 text-xs font-medium disabled:opacity-50 ${BUTTON_VARIANTS.primary}`}
                    >
                      <Plus className="h-3.5 w-3.5" /> Assign
                    </button>
                  </div>
                )}
              </div>

              {/* Effective Permissions */}
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Effective Permissions ({selectedUser.permissions?.length ?? 0})
                </p>
                <div className="flex max-h-36 flex-wrap gap-1 overflow-y-auto rounded-xl border border-slate-200 p-2.5 dark:border-slate-800">
                  {selectedUser.permissions && selectedUser.permissions.length > 0 ? (
                    selectedUser.permissions.map((perm) => (
                      <code
                        key={perm}
                        className="rounded bg-blue-50 px-1.5 py-0.5 font-mono text-[11px] text-blue-800 dark:bg-blue-950/60 dark:text-blue-200"
                      >
                        {perm}
                      </code>
                    ))
                  ) : (
                    <span className="text-xs text-slate-500">None</span>
                  )}
                </div>
              </div>

              {/* Session link */}
              <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                <a
                  href={`${APP_ROUTES.ADMIN_SESSIONS}?userId=${encodeURIComponent(selectedUser.id)}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Inspect User Sessions Contract →
                </a>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Edit User Modal */}
      {editingUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-user-dialog-title"
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <h3
                id="edit-user-dialog-title"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Edit User Profile ({editingUser.email})
              </h3>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                aria-label="Close edit dialog"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveUserEdit} className="mt-4 space-y-3.5">
              {editError && (
                <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {editError}
                </p>
              )}
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Display Name
                </label>
                <input
                  type="text"
                  value={editForm.displayName}
                  onChange={(e) => setEditForm((f) => ({ ...f, displayName: e.target.value }))}
                  className={INPUT_BASE_CLASSES}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    First Name
                  </label>
                  <input
                    type="text"
                    value={editForm.firstName}
                    onChange={(e) => setEditForm((f) => ({ ...f, firstName: e.target.value }))}
                    className={INPUT_BASE_CLASSES}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={editForm.lastName}
                    onChange={(e) => setEditForm((f) => ({ ...f, lastName: e.target.value }))}
                    className={INPUT_BASE_CLASSES}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Profile Picture URL
                </label>
                <input
                  type="url"
                  value={editForm.profilePicture}
                  onChange={(e) => setEditForm((f) => ({ ...f, profilePicture: e.target.value }))}
                  placeholder="https://..."
                  className={INPUT_BASE_CLASSES}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={editSubmitting}
                  onClick={() => setEditingUser(null)}
                  className={`rounded-lg px-4 py-2 text-sm font-medium ${BUTTON_VARIANTS.outline}`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSubmitting}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-50 ${BUTTON_VARIANTS.primary}`}
                >
                  <ShieldCheck className="h-4 w-4" />
                  {editSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Status Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(pendingStatus)}
        title={
          pendingStatus?.actionType === 'block'
            ? 'Suspend User Account'
            : pendingStatus?.actionType === 'unblock'
              ? 'Unblock User Account'
              : pendingStatus?.actionType === 'deactivate'
                ? 'Deactivate User Account'
                : 'Activate User Account'
        }
        description={
          pendingStatus
            ? `Confirm changing account status for ${pendingStatus.user.email}. This immediately affects backend authorization checks.`
            : ''
        }
        confirmLabel="Confirm Status Change"
        variant={
          pendingStatus?.actionType === 'block' || pendingStatus?.actionType === 'deactivate'
            ? 'danger'
            : 'primary'
        }
        busy={actionBusy}
        onConfirm={() => void confirmStatusMutation()}
        onCancel={() => setPendingStatus(null)}
      />

      {/* Role Assignment Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(pendingRoleAction)}
        title={
          pendingRoleAction?.mode === 'assign' ? 'Assign RBAC Role' : 'Revoke RBAC Role'
        }
        description={
          pendingRoleAction
            ? `${
                pendingRoleAction.mode === 'assign' ? 'Grant' : 'Revoke'
              } role ${pendingRoleAction.roleName} for ${pendingRoleAction.user.email}? Backend RBAC cache will update immediately.`
            : ''
        }
        confirmLabel={pendingRoleAction?.mode === 'assign' ? 'Assign Role' : 'Revoke Role'}
        variant={pendingRoleAction?.mode === 'revoke' ? 'danger' : 'primary'}
        busy={actionBusy}
        onConfirm={() => void confirmRoleMutation()}
        onCancel={() => setPendingRoleAction(null)}
      />
    </div>
  );
}
