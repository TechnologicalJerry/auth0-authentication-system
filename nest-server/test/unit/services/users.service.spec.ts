import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UsersService } from '../../../src/modules/users/users.service.js';
import type { UsersRepository } from '../../../src/modules/users/users.repository.js';
import type { AuthCacheService } from '../../../src/infrastructure/cache/auth-cache.service.js';
import type { AuditLogsService } from '../../../src/modules/audit-logs/audit-logs.service.js';
import { MOCK_AUTH0_USER, MOCK_USER_CONTEXT } from '../../helpers/mock-auth0.js';
import { ErrorCode } from '../../../src/common/enums/error-code.enum.js';

describe('UsersService', () => {
  let usersService: UsersService;
  let mockUsersRepo: {
    findByAuth0UserId: ReturnType<typeof vi.fn>;
    upsertFromAuth0: ReturnType<typeof vi.fn>;
    updateLastLogin: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };
  let mockAuthCache: {
    getUserContext: ReturnType<typeof vi.fn>;
    invalidateUser: ReturnType<typeof vi.fn>;
  };
  let mockAuditLogs: { log: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockUsersRepo = {
      findByAuth0UserId: vi.fn(),
      upsertFromAuth0: vi.fn(),
      updateLastLogin: vi.fn().mockResolvedValue(undefined),
      findById: vi.fn(),
      update: vi.fn(),
    };
    mockAuthCache = {
      getUserContext: vi.fn(),
      invalidateUser: vi.fn().mockResolvedValue(undefined),
    };
    mockAuditLogs = {
      log: vi.fn().mockResolvedValue(undefined),
    };

    usersService = new UsersService(
      mockUsersRepo as unknown as UsersRepository,
      mockAuthCache as unknown as AuthCacheService,
      mockAuditLogs as unknown as AuditLogsService,
    );
  });

  it('resolves active existing user context from cache during syncAuth0User', async () => {
    mockUsersRepo.findByAuth0UserId.mockResolvedValueOnce({
      id: MOCK_USER_CONTEXT.id,
      auth0UserId: MOCK_AUTH0_USER.sub,
    });
    mockAuthCache.getUserContext.mockResolvedValueOnce(MOCK_USER_CONTEXT);

    const result = await usersService.syncAuth0User(MOCK_AUTH0_USER);

    expect(result).toEqual(MOCK_USER_CONTEXT);
    expect(mockUsersRepo.updateLastLogin).toHaveBeenCalledWith(MOCK_AUTH0_USER.sub);
  });

  it('rejects inactive accounts with USER_INACTIVE', async () => {
    mockUsersRepo.findByAuth0UserId.mockResolvedValueOnce({
      id: MOCK_USER_CONTEXT.id,
      auth0UserId: MOCK_AUTH0_USER.sub,
    });
    mockAuthCache.getUserContext.mockResolvedValueOnce({
      ...MOCK_USER_CONTEXT,
      isActive: false,
    });

    await expect(usersService.syncAuth0User(MOCK_AUTH0_USER)).rejects.toMatchObject({
      code: ErrorCode.USER_INACTIVE,
      statusCode: 403,
    });
  });

  it('rejects blocked accounts with USER_BLOCKED', async () => {
    mockUsersRepo.findByAuth0UserId.mockResolvedValueOnce({
      id: MOCK_USER_CONTEXT.id,
      auth0UserId: MOCK_AUTH0_USER.sub,
    });
    mockAuthCache.getUserContext.mockResolvedValueOnce({
      ...MOCK_USER_CONTEXT,
      isBlocked: true,
    });

    await expect(usersService.syncAuth0User(MOCK_AUTH0_USER)).rejects.toMatchObject({
      code: ErrorCode.USER_BLOCKED,
      statusCode: 403,
    });
  });

  it('invalidates user cache and creates audit log on status update', async () => {
    const now = new Date();
    mockUsersRepo.findById.mockResolvedValueOnce({
      id: MOCK_USER_CONTEXT.id,
      auth0UserId: MOCK_AUTH0_USER.sub,
      email: 'testuser@example.com',
      emailVerified: true,
      firstName: 'Test',
      lastName: 'User',
      displayName: 'tester',
      profilePicture: null,
      isActive: true,
      isBlocked: false,
      lastLoginAt: now,
      createdAt: now,
      updatedAt: now,
    });
    mockUsersRepo.update.mockResolvedValueOnce({
      id: MOCK_USER_CONTEXT.id,
      auth0UserId: MOCK_AUTH0_USER.sub,
      email: 'testuser@example.com',
      emailVerified: true,
      firstName: 'Test',
      lastName: 'User',
      displayName: 'tester',
      profilePicture: null,
      isActive: false,
      isBlocked: false,
      lastLoginAt: now,
      createdAt: now,
      updatedAt: now,
    });
    mockAuthCache.getUserContext.mockResolvedValueOnce({
      ...MOCK_USER_CONTEXT,
      isActive: false,
    });

    const dto = await usersService.updateUserStatus(
      MOCK_USER_CONTEXT.id,
      { isActive: false },
      'actor-admin-id',
    );

    expect(dto.isActive).toBe(false);
    expect(mockAuthCache.invalidateUser).toHaveBeenCalledWith(MOCK_AUTH0_USER.sub);
    expect(mockAuditLogs.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'USER_STATUS_UPDATED',
        resourceId: MOCK_USER_CONTEXT.id,
      }),
    );
  });
});
