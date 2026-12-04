import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { z } from 'zod';
import { ConfirmDialog } from '@/features/administration/components/shared/ConfirmDialog';
import { useAuthorization } from '@/features/authorization/hooks/useAuthorization';
import { useNotifications } from '@/features/notifications/hooks/useNotifications';
import { PERMISSIONS } from '@/lib/constants/permissions';
import { BUTTON_VARIANTS, INPUT_BASE_CLASSES } from '@/lib/utils/ui-classes';
import { apiClient } from '@/services/api/api-client';
import { isBackendApiError } from '@/services/api/api-error';
import type { BackendPermissionDto, BackendRoleDto } from '@/services/api/api-types';

const roleFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Role name must be at least 2 characters')
    .max(50, 'Role name must not exceed 50 characters')
    .regex(
      /^[A-Z0-9_]+$/,
      'Role name must contain only uppercase letters, numbers, and underscores',
    ),
  description: z.string().trim().max(255, 'Description must be 255 characters or less').optional(),
});

function extractPermissionNames(role: BackendRoleDto): string[] {
  if (!role.permissions) return [];
  return role.permissions.map((perm) => (typeof perm === 'string' ? perm : perm.name));
}

/**
 * Full RBAC Role Management console (list, inspect, create custom, edit metadata, delete custom, assign permissions).
 */
export function AdminRolesManager() {
  const { hasPermission } = useAuthorization();
  const { notifySuccess, notifyError } = useNotifications();

  const canCreate = hasPermission(PERMISSIONS.ROLES_CREATE);
  const canUpdate = hasPermission(PERMISSIONS.ROLES_UPDATE);
  const canDelete = hasPermission(PERMISSIONS.ROLES_DELETE);
  const canManagePermissions = hasPermission(PERMISSIONS.PERMISSIONS_MANAGE);

  const [roles, setRoles] = useState<BackendRoleDto[]>([]);
  const [permissionsCatalog, setPermissionsCatalog] = useState<BackendPermissionDto[]>([]);
  const [selectedRole, setSelectedRole] = useState<BackendRoleDto | null>(null);
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create / Edit modal state
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [roleForm, setRoleForm] = useState({ name: '', description: '' });
  const [formError, setFormError] = useState<string | null>(null);
  const [formSubmitting, setFormSubmitting] = useState(false);

  // Destructive confirmation dialogs
  const [roleToDelete, setRoleToDelete] = useState<BackendRoleDto | null>(null);
  const [confirmSavePermissions, setConfirmSavePermissions] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  const loadRolesAndCatalog = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const [rolesRes, permsRes] = await Promise.all([
        apiClient.getRoles({ page: 1, limit: 100 }, signal),
        apiClient.getPermissions({ page: 1, limit: 200 }, signal),
      ]);
      if (signal?.aborted) return;

      const roleList = Array.isArray(rolesRes.data)
        ? rolesRes.data
        : rolesRes.data.items ?? rolesRes.data.data ?? [];
      const permList = Array.isArray(permsRes.data)
        ? permsRes.data
        : permsRes.data.items ?? permsRes.data.data ?? [];

      setRoles(roleList);
      setPermissionsCatalog(permList);
      setSelectedRole((prev) => {
        const updated = prev ? roleList.find((r) => r.id === prev.id) ?? roleList[0] ?? null : roleList[0] ?? null;
        return updated;
      });
    } catch (err) {
      if (signal?.aborted) return;
      setError(
        isBackendApiError(err) ? err.message : 'Unable to retrieve backend roles catalog.',
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadRolesAndCatalog(controller.signal);
    return () => controller.abort();
  }, [loadRolesAndCatalog]);

  useEffect(() => {
    if (!selectedRole) {
      setSelectedPermissionIds([]);
      return;
    }
    const rolePermNames = new Set(extractPermissionNames(selectedRole));
    const matchedIds = permissionsCatalog
      .filter((p) => rolePermNames.has(p.name))
      .map((p) => p.id);
    setSelectedPermissionIds(matchedIds);
  }, [permissionsCatalog, selectedRole]);

  const openCreateModal = () => {
    setRoleForm({ name: '', description: '' });
    setFormError(null);
    setModalMode('create');
  };

  const openEditModal = (role: BackendRoleDto) => {
    setSelectedRole(role);
    setRoleForm({ name: role.name, description: role.description ?? '' });
    setFormError(null);
    setModalMode('edit');
  };

  const handleSaveRoleForm = async (event: React.FormEvent) => {
    event.preventDefault();
    const normalizedInput = {
      name: roleForm.name.trim().toUpperCase(),
      description: roleForm.description.trim() || undefined,
    };

    const parsed = roleFormSchema.safeParse(normalizedInput);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Invalid role data.');
      return;
    }

    setFormSubmitting(true);
    setFormError(null);

    try {
      if (modalMode === 'create') {
        const res = await apiClient.createRole({
          name: parsed.data.name,
          description: parsed.data.description,
        });
        notifySuccess('Role created', `Created custom role ${res.data.name}.`);
        setModalMode(null);
        await loadRolesAndCatalog();
        setSelectedRole(res.data);
      } else if (modalMode === 'edit' && selectedRole) {
        const res = await apiClient.updateRole(selectedRole.id, {
          name: selectedRole.isSystem ? undefined : parsed.data.name,
          description: parsed.data.description,
        });
        notifySuccess('Role updated', `Updated role ${res.data.name}.`);
        setModalMode(null);
        await loadRolesAndCatalog();
      }
    } catch (err) {
      const msg = isBackendApiError(err) ? err.message : 'Unable to save role.';
      setFormError(msg);
      notifyError('Role operation failed', msg);
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleDeleteRole = async () => {
    if (!roleToDelete) return;
    setActionBusy(true);
    try {
      await apiClient.deleteRole(roleToDelete.id);
      notifySuccess('Role deleted', `Deleted custom role ${roleToDelete.name}.`);
      setRoleToDelete(null);
      setSelectedRole(null);
      await loadRolesAndCatalog();
    } catch (err) {
      notifyError('Role deletion failed', isBackendApiError(err) ? err.message : undefined);
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveRolePermissions = async () => {
    if (!selectedRole) return;
    setActionBusy(true);
    try {
      await apiClient.updateRolePermissions(selectedRole.id, {
        permissionIds: selectedPermissionIds,
      });
      notifySuccess(
        'Permissions updated',
        `Updated permission bindings for ${selectedRole.name}.`,
      );
      setConfirmSavePermissions(false);
      await loadRolesAndCatalog();
    } catch (err) {
      notifyError(
        'Permission update failed',
        isBackendApiError(err) ? err.message : undefined,
      );
    } finally {
      setActionBusy(false);
    }
  };

  const permissionsChanged = useMemo(() => {
    if (!selectedRole) return false;
    const currentNames = new Set(extractPermissionNames(selectedRole));
    const currentIds = permissionsCatalog
      .filter((p) => currentNames.has(p.name))
      .map((p) => p.id)
      .sort();
    const nextIds = [...selectedPermissionIds].sort();
    return JSON.stringify(currentIds) !== JSON.stringify(nextIds);
  }, [permissionsCatalog, selectedPermissionIds, selectedRole]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <Shield className="mt-0.5 h-5 w-5 text-blue-600 dark:text-blue-400" />
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Role & Permission Binding Management
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Canonical 5 system roles remain protected against deletion. Custom roles and permission mappings enforce backend RBAC checks.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void loadRolesAndCatalog()}
            disabled={loading}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium disabled:opacity-60 ${BUTTON_VARIANTS.outline}`}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {canCreate && (
            <button
              type="button"
              onClick={openCreateModal}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium ${BUTTON_VARIANTS.primary}`}
            >
              <Plus className="h-4 w-4" />
              Create Custom Role
            </button>
          )}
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

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Role List */}
        <div className="space-y-3">
          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              Loading roles...
            </div>
          ) : roles.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              No roles returned from backend.
            </div>
          ) : (
            roles.map((role) => {
              const selected = selectedRole?.id === role.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setSelectedRole(role)}
                  className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                    selected
                      ? 'border-blue-500 bg-blue-50/60 shadow-sm dark:border-blue-500 dark:bg-blue-950/30'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <code className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                      {role.name}
                    </code>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {role.isSystem ? 'System' : 'Custom'}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                    {role.description || 'No description'}
                  </p>
                  <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{role.userCount ?? 0} users</span>
                    <span>{extractPermissionNames(role).length} permissions</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Role Details & Permission Assignment */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          {!selectedRole ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              Select a role to inspect metadata and permission mappings.
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <code className="font-mono text-lg font-bold text-slate-900 dark:text-white">
                      {selectedRole.name}
                    </code>
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                      {selectedRole.isSystem ? 'Canonical System Role' : 'Custom Role'}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    {selectedRole.description || 'No description set.'}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Associated Users: <strong>{selectedRole.userCount ?? 0}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {canUpdate && (
                    <button
                      type="button"
                      onClick={() => openEditModal(selectedRole)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${BUTTON_VARIANTS.outline}`}
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit Metadata
                    </button>
                  )}
                  {canDelete && !selectedRole.isSystem && (
                    <button
                      type="button"
                      onClick={() => setRoleToDelete(selectedRole)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${BUTTON_VARIANTS.danger}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete Role
                    </button>
                  )}
                </div>
              </div>

              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Assigned Permissions ({selectedPermissionIds.length})
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {canManagePermissions
                        ? 'Toggle permissions below and save to update backend RBAC role bindings.'
                        : 'Read-only view (permissions:manage required to alter bindings).'}
                    </p>
                  </div>

                  {canManagePermissions && permissionsChanged && (
                    <button
                      type="button"
                      onClick={() => setConfirmSavePermissions(true)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium ${BUTTON_VARIANTS.primary}`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Save Permission Bindings
                    </button>
                  )}
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {permissionsCatalog.map((perm) => {
                    const checked = selectedPermissionIds.includes(perm.id);
                    return (
                      <label
                        key={perm.id}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs transition-colors ${
                          checked
                            ? 'border-blue-200 bg-blue-50/40 dark:border-blue-900/60 dark:bg-blue-950/20'
                            : 'border-slate-200 dark:border-slate-800'
                        } ${!canManagePermissions ? 'cursor-default opacity-85' : ''}`}
                      >
                        <input
                          type="checkbox"
                          disabled={!canManagePermissions}
                          checked={checked}
                          onChange={() => {
                            setSelectedPermissionIds((prev) =>
                              prev.includes(perm.id)
                                ? prev.filter((id) => id !== perm.id)
                                : [...prev, perm.id],
                            );
                          }}
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        <div>
                          <code className="font-mono font-semibold text-slate-900 dark:text-white">
                            {perm.name}
                          </code>
                          {perm.description && (
                            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                              {perm.description}
                            </p>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="role-modal-title"
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <h3 id="role-modal-title" className="text-base font-bold text-slate-900 dark:text-white">
                {modalMode === 'create' ? 'Create Custom Role' : `Edit Role (${selectedRole?.name})`}
              </h3>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                aria-label="Close role dialog"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveRoleForm} className="mt-4 space-y-3.5">
              {formError && (
                <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {formError}
                </p>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Role Key (UPPER_SNAKE_CASE)
                </label>
                <input
                  type="text"
                  disabled={modalMode === 'edit' && Boolean(selectedRole?.isSystem)}
                  value={roleForm.name}
                  onChange={(e) => setRoleForm((f) => ({ ...f, name: e.target.value.toUpperCase() }))}
                  placeholder="e.g. AUDITOR"
                  className={`${INPUT_BASE_CLASSES} font-mono`}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={roleForm.description}
                  onChange={(e) => setRoleForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Describe the responsibilities of this role..."
                  className={INPUT_BASE_CLASSES}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={formSubmitting}
                  onClick={() => setModalMode(null)}
                  className={`rounded-lg px-4 py-2 text-sm font-medium ${BUTTON_VARIANTS.outline}`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className={`rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-50 ${BUTTON_VARIANTS.primary}`}
                >
                  {formSubmitting ? 'Saving...' : modalMode === 'create' ? 'Create Role' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(roleToDelete)}
        title="Delete Custom Role"
        description={
          roleToDelete
            ? `Permanently delete ${roleToDelete.name}? Existing role-user assignments will be removed on the backend.`
            : ''
        }
        confirmLabel="Delete Role"
        variant="danger"
        busy={actionBusy}
        onConfirm={() => void handleDeleteRole()}
        onCancel={() => setRoleToDelete(null)}
      />

      <ConfirmDialog
        open={confirmSavePermissions}
        title="Update Role Permissions"
        description={
          selectedRole
            ? `Save ${selectedPermissionIds.length} permission assignments for ${selectedRole.name}?`
            : ''
        }
        confirmLabel="Update Permissions"
        variant="primary"
        busy={actionBusy}
        onConfirm={() => void handleSaveRolePermissions()}
        onCancel={() => setConfirmSavePermissions(false)}
      />
    </div>
  );
}
