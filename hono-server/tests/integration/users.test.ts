import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';
import type { Hono } from 'hono';
import { getTestApp } from '../helpers/test-app.js';
import { verifyAccessToken } from '../../src/integrations/auth0/auth0.verifier.js';
import { usersService } from '../../src/modules/users/users.service.js';
import {
  MOCK_AUTH0_USER,
  MOCK_ADMIN_USER,
  createMockBearerHeader,
} from '../helpers/mock-auth0.js';
import { SYSTEM_ROLES } from '../../src/common/constants/roles.constants.js';
import type { AppContext } from '../../src/app.js';

vi.mock('../../src/integrations/auth0/auth0.verifier.js', () => ({
  verifyAccessToken: vi.fn(),
}));

vi.mock('../../src/modules/users/users.service.js', () => ({
  usersService: {
    syncAuth0User: vi.fn(),
    getProfileByAuth0Id: vi.fn(),
    updateProfileByAuth0Id: vi.fn(),
    getUsers: vi.fn(),
    getUserById: vi.fn(),
    updateUser: vi.fn(),
    updateUserStatus: vi.fn(),
  },
}));

vi.mock('../../src/infrastructure/redis/redis.service.js', () => ({
  redisService: {
    consumeRateLimit: vi.fn().mockResolvedValue({
      allowed: true,
      remaining: 99,
      limit: 100,
      resetTimeMs: 60000,
      retryAfterSeconds: 0,
    }),
  },
}));

describe('Users Integration Tests', () => {
  let app: Hono<AppContext>;

  beforeAll(() => {
    app = getTestApp();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /api/v1/users/me', () => {
    it('returns caller profile for authenticated user', async () => {
      vi.mocked(verifyAccessToken).mockResolvedValueOnce({ user: MOCK_AUTH0_USER } as any);
      vi.mocked(usersService.syncAuth0User).mockResolvedValueOnce({
        id: 'usr-1234',
        auth0UserId: MOCK_AUTH0_USER.sub,
        email: 'testuser@example.com',
        isActive: true,
        isBlocked: false,
        roles: ['USER'],
        permissions: ['users:read'],
      });

      vi.mocked(usersService.getProfileByAuth0Id).mockResolvedValueOnce({
        id: 'usr-1234',
        auth0UserId: MOCK_AUTH0_USER.sub,
        email: 'testuser@example.com',
        emailVerified: true,
        firstName: 'Test',
        lastName: 'User',
        displayName: 'Test User',
        profilePicture: null,
        isActive: true,
        isBlocked: false,
        lastLoginAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        roles: ['USER'],
        permissions: ['users:read'],
      });

      const res = await app.request('/api/v1/users/me', {
        headers: createMockBearerHeader(),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data.email).toBe('testuser@example.com');
    });
  });

  describe('GET /api/v1/users (list users)', () => {
    it('denies access if user lacks users:read permission', async () => {
      vi.mocked(verifyAccessToken).mockResolvedValueOnce({ user: MOCK_AUTH0_USER } as any);
      vi.mocked(usersService.syncAuth0User).mockResolvedValueOnce({
        id: 'usr-1234',
        auth0UserId: MOCK_AUTH0_USER.sub,
        email: 'testuser@example.com',
        isActive: true,
        isBlocked: false,
        roles: ['USER'],
        permissions: [],
      });

      const res = await app.request('/api/v1/users', {
        headers: createMockBearerHeader(),
      });

      expect(res.status).toBe(403);
      const body = await res.json();
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('INSUFFICIENT_PERMISSIONS');
    });

    it('returns paginated list when caller is ADMIN', async () => {
      vi.mocked(verifyAccessToken).mockResolvedValueOnce({ user: MOCK_ADMIN_USER } as any);
      vi.mocked(usersService.syncAuth0User).mockResolvedValueOnce({
        id: 'usr-admin',
        auth0UserId: MOCK_ADMIN_USER.sub,
        email: 'admin@example.com',
        isActive: true,
        isBlocked: false,
        roles: [SYSTEM_ROLES.ADMIN],
        permissions: ['users:read', 'users:create', 'users:update'],
      });

      vi.mocked(usersService.getUsers).mockResolvedValueOnce({
        items: [
          {
            id: 'usr-1',
            auth0UserId: 'auth0|1',
            email: 'user1@example.com',
            emailVerified: true,
            firstName: 'One',
            lastName: 'User',
            displayName: null,
            profilePicture: null,
            isActive: true,
            isBlocked: false,
            lastLoginAt: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ],
        pagination: { total: 1, page: 1, limit: 20, totalPages: 1 },
      });

      const res = await app.request('/api/v1/users', {
        headers: createMockBearerHeader('admin-token'),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data.length).toBe(1);
    });
  });
});
