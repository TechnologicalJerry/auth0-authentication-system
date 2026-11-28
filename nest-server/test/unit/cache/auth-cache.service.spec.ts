import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthCacheService } from '../../../src/infrastructure/cache/auth-cache.service.js';
import type { RedisService } from '../../../src/infrastructure/redis/redis.service.js';
import type { UsersRepository } from '../../../src/modules/users/users.repository.js';
import { MOCK_USER_CONTEXT } from '../../helpers/mock-auth0.js';

describe('AuthCacheService', () => {
  let authCacheService: AuthCacheService;
  let mockRedisService: {
    get: ReturnType<typeof vi.fn>;
    set: ReturnType<typeof vi.fn>;
    del: ReturnType<typeof vi.fn>;
    delByPrefix: ReturnType<typeof vi.fn>;
  };
  let mockUsersRepository: {
    getUserContext: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mockRedisService = {
      get: vi.fn(),
      set: vi.fn().mockResolvedValue(true),
      del: vi.fn().mockResolvedValue(1),
      delByPrefix: vi.fn().mockResolvedValue(3),
    };
    mockUsersRepository = {
      getUserContext: vi.fn(),
    };

    authCacheService = new AuthCacheService(
      mockRedisService as unknown as RedisService,
      mockUsersRepository as unknown as UsersRepository,
    );
  });

  it('returns cached user context immediately on cache hit without querying DB', async () => {
    mockRedisService.get.mockResolvedValueOnce(MOCK_USER_CONTEXT);

    const result = await authCacheService.getUserContext(MOCK_USER_CONTEXT.auth0UserId);

    expect(result).toEqual(MOCK_USER_CONTEXT);
    expect(mockRedisService.get).toHaveBeenCalledWith(`auth:user:${MOCK_USER_CONTEXT.auth0UserId}`);
    expect(mockUsersRepository.getUserContext).not.toHaveBeenCalled();
  });

  it('queries DB on cache miss and stores result in Redis with TTL', async () => {
    mockRedisService.get.mockResolvedValueOnce(null);
    mockUsersRepository.getUserContext.mockResolvedValueOnce(MOCK_USER_CONTEXT);

    const result = await authCacheService.getUserContext(MOCK_USER_CONTEXT.auth0UserId);

    expect(result).toEqual(MOCK_USER_CONTEXT);
    expect(mockUsersRepository.getUserContext).toHaveBeenCalledWith(MOCK_USER_CONTEXT.auth0UserId);
    expect(mockRedisService.set).toHaveBeenCalledWith(
      `auth:user:${MOCK_USER_CONTEXT.auth0UserId}`,
      MOCK_USER_CONTEXT,
      { ttlSeconds: expect.any(Number) },
    );
  });

  it('returns null and skips caching when user context does not exist in DB', async () => {
    mockRedisService.get.mockResolvedValueOnce(null);
    mockUsersRepository.getUserContext.mockResolvedValueOnce(null);

    const result = await authCacheService.getUserContext('auth0|missing');

    expect(result).toBeNull();
    expect(mockRedisService.set).not.toHaveBeenCalled();
  });

  it('invalidates single user, multiple users, and all users properly', async () => {
    await authCacheService.invalidateUser('auth0|1');
    expect(mockRedisService.del).toHaveBeenCalledWith('auth:user:auth0|1');

    await authCacheService.invalidateUsers(['auth0|2', 'auth0|3']);
    expect(mockRedisService.del).toHaveBeenCalledWith(['auth:user:auth0|2', 'auth:user:auth0|3']);

    await authCacheService.invalidateAll();
    expect(mockRedisService.delByPrefix).toHaveBeenCalledWith('auth:user:');
  });
});
