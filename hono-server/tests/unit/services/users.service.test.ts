import { describe, it, expect, vi, beforeEach } from 'vitest';
import { usersService } from '../../../src/modules/users/users.service.js';
import { usersRepository } from '../../../src/modules/users/users.repository.js';
import { authCacheService } from '../../../src/infrastructure/cache/auth-cache.service.js';
import { auditLogsService } from '../../../src/modules/audit-logs/audit-logs.service.js';
import { ErrorCode } from '../../../src/common/enums/error-code.enum.js';
import { MOCK_AUTH0_USER } from '../../helpers/mock-auth0.js';

describe('UsersService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('syncAuth0User', () => {
    it('should reject deactivated user with USER_INACTIVE error', async () => {
      vi.spyOn(usersRepository, 'findByAuth0UserId').mockResolvedValueOnce({
        id: 'u-1',
        auth0UserId: MOCK_AUTH0_USER.sub,
        email: 'test@example.com',
        emailVerified: true,
        firstName: null,
        lastName: null,
        displayName: null,
        profilePicture: null,
        isActive: false,
        isBlocked: false,
        lastLoginAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      vi.spyOn(usersRepository, 'updateLastLogin').mockResolvedValueOnce(undefined as any);

      vi.spyOn(authCacheService, 'getUserContext').mockResolvedValueOnce({
        id: 'u-1',
        auth0UserId: MOCK_AUTH0_USER.sub,
        email: 'test@example.com',
        emailVerified: true,
        firstName: null,
        lastName: null,
        displayName: null,
        profilePicture: null,
        isActive: false,
        isBlocked: false,
        roles: ['USER'],
        permissions: [],
      });

      await expect(usersService.syncAuth0User(MOCK_AUTH0_USER)).rejects.toThrowError(
        expect.objectContaining({ code: ErrorCode.USER_INACTIVE }),
      );
    });

    it('should reject suspended user with USER_BLOCKED error', async () => {
      vi.spyOn(usersRepository, 'findByAuth0UserId').mockResolvedValueOnce({
        id: 'u-2',
        auth0UserId: MOCK_AUTH0_USER.sub,
        email: 'test@example.com',
        emailVerified: true,
        firstName: null,
        lastName: null,
        displayName: null,
        profilePicture: null,
        isActive: true,
        isBlocked: true,
        lastLoginAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      vi.spyOn(usersRepository, 'updateLastLogin').mockResolvedValueOnce(undefined as any);

      vi.spyOn(authCacheService, 'getUserContext').mockResolvedValueOnce({
        id: 'u-2',
        auth0UserId: MOCK_AUTH0_USER.sub,
        email: 'test@example.com',
        emailVerified: true,
        firstName: null,
        lastName: null,
        displayName: null,
        profilePicture: null,
        isActive: true,
        isBlocked: true,
        roles: ['USER'],
        permissions: [],
      });

      await expect(usersService.syncAuth0User(MOCK_AUTH0_USER)).rejects.toThrowError(
        expect.objectContaining({ code: ErrorCode.USER_BLOCKED }),
      );
    });
  });

  describe('updateProfileByAuth0Id', () => {
    it('invalidates cache and logs audit event on profile update', async () => {
      const mockRecord = {
        id: 'u-3',
        auth0UserId: 'auth0|user-3',
        email: 'test3@example.com',
        emailVerified: true,
        firstName: 'Updated',
        lastName: 'Name',
        displayName: 'Updated Name',
        profilePicture: null,
        isActive: true,
        isBlocked: false,
        lastLoginAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.spyOn(usersRepository, 'findByAuth0UserId').mockResolvedValueOnce(mockRecord);
      vi.spyOn(usersRepository, 'update').mockResolvedValueOnce(mockRecord);
      const invalidateSpy = vi.spyOn(authCacheService, 'invalidateUser').mockResolvedValueOnce();
      const auditSpy = vi.spyOn(auditLogsService, 'log').mockResolvedValueOnce();
      vi.spyOn(authCacheService, 'getUserContext').mockResolvedValueOnce({
        ...mockRecord,
        roles: ['USER'],
        permissions: [],
      });

      const res = await usersService.updateProfileByAuth0Id('auth0|user-3', {
        firstName: 'Updated',
      });

      expect(invalidateSpy).toHaveBeenCalledWith('auth0|user-3');
      expect(auditSpy).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'USER_PROFILE_UPDATED' }),
      );
      expect(res.firstName).toBe('Updated');
    });
  });
});
