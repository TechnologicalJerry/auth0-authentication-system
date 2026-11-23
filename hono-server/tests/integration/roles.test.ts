import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';
import type { Hono } from 'hono';
import { getTestApp } from '../helpers/test-app.js';
import { verifyAccessToken } from '../../src/integrations/auth0/auth0.verifier.js';
import { usersService } from '../../src/modules/users/users.service.js';
import { rolesService } from '../../src/modules/roles/roles.service.js';
import {
  MOCK_ADMIN_USER,
  MOCK_AUTH0_USER,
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
  },
}));

vi.mock('../../src/modules/roles/roles.service.js', () => ({
  rolesService: {
    getRoles: vi.fn(),
    getRoleById: vi.fn(),
    createRole: vi.fn(),
    updateRole: vi.fn(),
    deleteRole: vi.fn(),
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

describe('Roles Integration Tests', () => {
  let app: Hono<AppContext>;

  beforeAll(() => {
    app = getTestApp();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /api/v1/roles', () => {
    it('denies access if caller lacks roles:read permission', async () => {
      vi.mocked(verifyAccessToken).mockResolvedValueOnce({ user: MOCK_AUTH0_USER } as any);
      vi.mocked(usersService.syncAuth0User).mockResolvedValueOnce({
        id: 'usr-regular',
        auth0UserId: MOCK_AUTH0_USER.sub,
        email: 'regular@example.com',
        isActive: true,
        isBlocked: false,
        roles: [SYSTEM_ROLES.USER],
        permissions: ['users:read'],
      });

      const res = await app.request('/api/v1/roles', {
        headers: createMockBearerHeader(),
      });

      expect(res.status).toBe(403);
      const body = await res.json();
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('INSUFFICIENT_PERMISSIONS');
    });

    it('returns all roles when caller holds roles:read permission', async () => {
      vi.mocked(verifyAccessToken).mockResolvedValueOnce({ user: MOCK_ADMIN_USER } as any);
      vi.mocked(usersService.syncAuth0User).mockResolvedValueOnce({
        id: 'usr-admin',
        auth0UserId: MOCK_ADMIN_USER.sub,
        email: 'admin@example.com',
        isActive: true,
        isBlocked: false,
        roles: [SYSTEM_ROLES.ADMIN],
        permissions: ['roles:read'],
      });

      vi.mocked(rolesService.getRoles).mockResolvedValueOnce([
        {
          id: 'role-1',
          name: SYSTEM_ROLES.SUPER_ADMIN,
          description: 'Root system administrator',
          isSystem: true,
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          permissions: ['*'],
          userCount: 1,
        },
      ]);

      const res = await app.request('/api/v1/roles', {
        headers: createMockBearerHeader('admin-token'),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data.length).toBe(1);
      expect(body.data[0].name).toBe(SYSTEM_ROLES.SUPER_ADMIN);
    });
  });
});
