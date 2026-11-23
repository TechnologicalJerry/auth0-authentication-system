import { describe, it, expect, vi, beforeEach } from 'vitest';
import { rolesService } from '../../../src/modules/roles/roles.service.js';
import { rolesRepository } from '../../../src/modules/roles/roles.repository.js';
import { usersRepository } from '../../../src/modules/users/users.repository.js';
import { authCacheService } from '../../../src/infrastructure/cache/auth-cache.service.js';
import { ErrorCode } from '../../../src/common/enums/error-code.enum.js';
import { SYSTEM_ROLES } from '../../../src/common/constants/roles.constants.js';

describe('RolesService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('deleteRole', () => {
    it('throws CANNOT_DELETE_SYSTEM_ROLE when attempting to delete system role', async () => {
      vi.spyOn(rolesRepository, 'findById').mockResolvedValueOnce({
        id: 'role-1',
        name: SYSTEM_ROLES.ADMIN,
        description: 'Admin',
        isSystem: true,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        permissions: [],
        _count: { userRoles: 0 },
      });

      await expect(rolesService.deleteRole('role-1')).rejects.toThrowError(
        expect.objectContaining({ code: ErrorCode.CANNOT_DELETE_SYSTEM_ROLE }),
      );
    });

    it('throws ROLE_IN_USE when role has active user assignments', async () => {
      vi.spyOn(rolesRepository, 'findById').mockResolvedValueOnce({
        id: 'role-2',
        name: 'CUSTOM_ROLE',
        description: 'Custom',
        isSystem: false,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        permissions: [],
        _count: { userRoles: 5 },
      });

      await expect(rolesService.deleteRole('role-2')).rejects.toThrowError(
        expect.objectContaining({ code: ErrorCode.ROLE_IN_USE }),
      );
    });
  });

  describe('assignRoleToUser', () => {
    it('prevents non-SUPER_ADMIN from assigning SUPER_ADMIN role', async () => {
      vi.spyOn(usersRepository, 'findById').mockResolvedValueOnce({
        id: 'user-1',
        auth0UserId: 'auth0|1',
      } as any);

      vi.spyOn(rolesRepository, 'findById').mockResolvedValueOnce({
        id: 'super-role-id',
        name: SYSTEM_ROLES.SUPER_ADMIN,
        isSystem: true,
        isActive: true,
        permissions: [],
        _count: { userRoles: 1 },
      } as any);

      await expect(
        rolesService.assignRoleToUser('user-1', 'super-role-id', 'actor-1', [SYSTEM_ROLES.ADMIN]),
      ).rejects.toThrowError(
        expect.objectContaining({ code: ErrorCode.SUPER_ADMIN_ASSIGNMENT_DENIED }),
      );
    });

    it('assigns role, invalidates user cache, and returns assignment dto', async () => {
      vi.spyOn(usersRepository, 'findById').mockResolvedValueOnce({
        id: 'user-1',
        auth0UserId: 'auth0|1',
      } as any);

      vi.spyOn(rolesRepository, 'findById').mockResolvedValueOnce({
        id: 'role-user-id',
        name: SYSTEM_ROLES.USER,
        isSystem: true,
        isActive: true,
        permissions: [],
        _count: { userRoles: 1 },
      } as any);

      vi.spyOn(rolesRepository, 'findUserRole').mockResolvedValueOnce(null);
      vi.spyOn(rolesRepository, 'assignRoleToUser').mockResolvedValueOnce({
        id: 'assignment-1',
        userId: 'user-1',
        roleId: 'role-user-id',
        createdAt: new Date(),
        role: { name: SYSTEM_ROLES.USER },
      } as any);

      const cacheSpy = vi.spyOn(authCacheService, 'invalidateUser').mockResolvedValueOnce();

      const result = await rolesService.assignRoleToUser('user-1', 'role-user-id', 'actor-1', [
        SYSTEM_ROLES.ADMIN,
      ]);

      expect(cacheSpy).toHaveBeenCalledWith('auth0|1');
      expect(result.roleName).toBe(SYSTEM_ROLES.USER);
    });
  });
});
