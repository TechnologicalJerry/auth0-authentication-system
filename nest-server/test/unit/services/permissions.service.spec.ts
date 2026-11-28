import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PermissionsService } from '../../../src/modules/permissions/permissions.service.js';
import type { PermissionsRepository } from '../../../src/modules/permissions/permissions.repository.js';
import type { RolesRepository } from '../../../src/modules/roles/roles.repository.js';
import type { AuthCacheService } from '../../../src/infrastructure/cache/auth-cache.service.js';
import type { AuditLogsService } from '../../../src/modules/audit-logs/audit-logs.service.js';
import { ErrorCode } from '../../../src/common/enums/error-code.enum.js';

describe('PermissionsService', () => {
  let permissionsService: PermissionsService;
  let mockPermsRepo: {
    findAll: ReturnType<typeof vi.fn>;
    findByIds: ReturnType<typeof vi.fn>;
    findByRoleId: ReturnType<typeof vi.fn>;
    setRolePermissions: ReturnType<typeof vi.fn>;
  };
  let mockRolesRepo: { findById: ReturnType<typeof vi.fn> };
  let mockAuthCache: { invalidateAll: ReturnType<typeof vi.fn> };
  let mockAuditLogs: { log: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockPermsRepo = {
      findAll: vi.fn(),
      findByIds: vi.fn(),
      findByRoleId: vi.fn(),
      setRolePermissions: vi.fn().mockResolvedValue(undefined),
    };
    mockRolesRepo = { findById: vi.fn() };
    mockAuthCache = { invalidateAll: vi.fn().mockResolvedValue(undefined) };
    mockAuditLogs = { log: vi.fn().mockResolvedValue(undefined) };

    permissionsService = new PermissionsService(
      mockPermsRepo as unknown as PermissionsRepository,
      mockRolesRepo as unknown as RolesRepository,
      mockAuthCache as unknown as AuthCacheService,
      mockAuditLogs as unknown as AuditLogsService,
    );
  });

  it('rejects unknown permission IDs when updating role permissions', async () => {
    mockRolesRepo.findById.mockResolvedValueOnce({ id: 'role-1', name: 'MANAGER' });
    mockPermsRepo.findByIds.mockResolvedValueOnce([{ id: 'perm-1' }]);

    await expect(
      permissionsService.updateRolePermissions('role-1', ['perm-1', 'perm-invalid'], 'actor-1'),
    ).rejects.toMatchObject({
      code: ErrorCode.INVALID_PERMISSION_IDS,
      statusCode: 400,
    });
  });

  it('updates role permissions, invalidates auth cache, and logs audit entry', async () => {
    const now = new Date();
    mockRolesRepo.findById.mockResolvedValueOnce({ id: 'role-1', name: 'MANAGER' });
    mockPermsRepo.findByIds.mockResolvedValueOnce([{ id: 'perm-1' }]);
    mockPermsRepo.findByRoleId.mockResolvedValueOnce([
      { id: 'perm-1', name: 'users:read', description: 'Read users', createdAt: now, updatedAt: now },
    ]);

    const res = await permissionsService.updateRolePermissions('role-1', ['perm-1'], 'actor-1');

    expect(res.roleId).toBe('role-1');
    expect(res.permissions).toHaveLength(1);
    expect(mockPermsRepo.setRolePermissions).toHaveBeenCalledWith('role-1', ['perm-1']);
    expect(mockAuthCache.invalidateAll).toHaveBeenCalled();
    expect(mockAuditLogs.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'ROLE_PERMISSIONS_UPDATED',
        resourceId: 'role-1',
      }),
    );
  });
});
