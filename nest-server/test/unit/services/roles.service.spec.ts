import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RolesService } from '../../../src/modules/roles/roles.service.js';
import type { RolesRepository } from '../../../src/modules/roles/roles.repository.js';
import type { UsersRepository } from '../../../src/modules/users/users.repository.js';
import type { AuthCacheService } from '../../../src/infrastructure/cache/auth-cache.service.js';
import type { AuditLogsService } from '../../../src/modules/audit-logs/audit-logs.service.js';
import { SYSTEM_ROLES } from '../../../src/common/constants/roles.constants.js';
import { ErrorCode } from '../../../src/common/enums/error-code.enum.js';

describe('RolesService', () => {
  let rolesService: RolesService;
  let mockRolesRepo: {
    findById: ReturnType<typeof vi.fn>;
    findByName: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
    findUserRole: ReturnType<typeof vi.fn>;
    assignRoleToUser: ReturnType<typeof vi.fn>;
    removeRoleFromUser: ReturnType<typeof vi.fn>;
    countUsersWithRole: ReturnType<typeof vi.fn>;
  };
  let mockUsersRepo: { findById: ReturnType<typeof vi.fn> };
  let mockAuthCache: {
    invalidateAll: ReturnType<typeof vi.fn>;
    invalidateUser: ReturnType<typeof vi.fn>;
  };
  let mockAuditLogs: { log: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockRolesRepo = {
      findById: vi.fn(),
      findByName: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      findUserRole: vi.fn(),
      assignRoleToUser: vi.fn(),
      removeRoleFromUser: vi.fn(),
      countUsersWithRole: vi.fn(),
    };
    mockUsersRepo = { findById: vi.fn() };
    mockAuthCache = {
      invalidateAll: vi.fn().mockResolvedValue(undefined),
      invalidateUser: vi.fn().mockResolvedValue(undefined),
    };
    mockAuditLogs = { log: vi.fn().mockResolvedValue(undefined) };

    rolesService = new RolesService(
      mockRolesRepo as unknown as RolesRepository,
      mockUsersRepo as unknown as UsersRepository,
      mockAuthCache as unknown as AuthCacheService,
      mockAuditLogs as unknown as AuditLogsService,
    );
  });

  it('prevents deleting immutable system roles', async () => {
    mockRolesRepo.findById.mockResolvedValueOnce({
      id: 'role-admin-id',
      name: SYSTEM_ROLES.ADMIN,
      isSystem: true,
      _count: { userRoles: 0 },
    });

    await expect(rolesService.deleteRole('role-admin-id')).rejects.toMatchObject({
      code: ErrorCode.CANNOT_DELETE_SYSTEM_ROLE,
      statusCode: 403,
    });
  });

  it('prevents deleting custom roles that are still assigned to users', async () => {
    mockRolesRepo.findById.mockResolvedValueOnce({
      id: 'role-custom-id',
      name: 'AUDITOR',
      isSystem: false,
      _count: { userRoles: 2 },
    });

    await expect(rolesService.deleteRole('role-custom-id')).rejects.toMatchObject({
      code: ErrorCode.ROLE_IN_USE,
      statusCode: 409,
    });
  });

  it('denies SUPER_ADMIN assignment if caller is not a SUPER_ADMIN', async () => {
    mockUsersRepo.findById.mockResolvedValueOnce({ id: 'user-1', auth0UserId: 'auth0|1' });
    mockRolesRepo.findById.mockResolvedValueOnce({
      id: 'role-sa-id',
      name: SYSTEM_ROLES.SUPER_ADMIN,
      isActive: true,
    });

    await expect(
      rolesService.assignRoleToUser('user-1', 'role-sa-id', 'actor-1', [SYSTEM_ROLES.ADMIN]),
    ).rejects.toMatchObject({
      code: ErrorCode.SUPER_ADMIN_ASSIGNMENT_DENIED,
      statusCode: 403,
    });
  });

  it('prevents revoking the last remaining SUPER_ADMIN in the system', async () => {
    mockUsersRepo.findById.mockResolvedValueOnce({ id: 'user-sa', auth0UserId: 'auth0|sa' });
    mockRolesRepo.findById.mockResolvedValueOnce({
      id: 'role-sa-id',
      name: SYSTEM_ROLES.SUPER_ADMIN,
    });
    mockRolesRepo.findUserRole.mockResolvedValueOnce({ id: 'ur-1' });
    mockRolesRepo.countUsersWithRole.mockResolvedValueOnce(1);

    await expect(
      rolesService.revokeRoleFromUser('user-sa', 'role-sa-id', 'actor-1', [SYSTEM_ROLES.SUPER_ADMIN]),
    ).rejects.toMatchObject({
      code: ErrorCode.LAST_SUPER_ADMIN_REVOCATION,
      statusCode: 403,
    });
  });
});
