import { describe, it, expect, vi, beforeEach } from 'vitest';
import { permissionsService } from '../../../src/modules/permissions/permissions.service.js';
import { permissionsRepository } from '../../../src/modules/permissions/permissions.repository.js';
import { rolesRepository } from '../../../src/modules/roles/roles.repository.js';
import { authCacheService } from '../../../src/infrastructure/cache/auth-cache.service.js';
import { ErrorCode } from '../../../src/common/enums/error-code.enum.js';

describe('PermissionsService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('updateRolePermissions', () => {
    it('throws INVALID_PERMISSION_IDS when specified permission IDs do not all exist', async () => {
      vi.spyOn(rolesRepository, 'findById').mockResolvedValueOnce({
        id: 'role-1',
        name: 'CUSTOM_ROLE',
      } as any);

      vi.spyOn(permissionsRepository, 'findByIds').mockResolvedValueOnce([
        { id: 'perm-1', name: 'users:read', description: null, createdAt: new Date(), updatedAt: new Date() },
      ]);

      await expect(
        permissionsService.updateRolePermissions('role-1', ['perm-1', 'perm-nonexistent']),
      ).rejects.toThrowError(
        expect.objectContaining({ code: ErrorCode.INVALID_PERMISSION_IDS }),
      );
    });

    it('updates role permissions and invalidates all user authorization caches', async () => {
      vi.spyOn(rolesRepository, 'findById').mockResolvedValueOnce({
        id: 'role-1',
        name: 'CUSTOM_ROLE',
      } as any);

      vi.spyOn(permissionsRepository, 'findByIds').mockResolvedValueOnce([
        { id: 'perm-1', name: 'users:read', description: null, createdAt: new Date(), updatedAt: new Date() },
      ]);

      vi.spyOn(permissionsRepository, 'setRolePermissions').mockResolvedValueOnce(undefined as any);
      vi.spyOn(permissionsRepository, 'findByRoleId').mockResolvedValueOnce([
        { id: 'perm-1', name: 'users:read', description: null, createdAt: new Date(), updatedAt: new Date() },
      ]);

      const invalidateAllSpy = vi.spyOn(authCacheService, 'invalidateAll').mockResolvedValueOnce();

      const result = await permissionsService.updateRolePermissions('role-1', ['perm-1']);

      expect(invalidateAllSpy).toHaveBeenCalled();
      expect(result.permissions.length).toBe(1);
    });
  });
});
