import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';
import type { Hono } from 'hono';
import { getTestApp } from '../helpers/test-app.js';
import { verifyAccessToken } from '../../src/integrations/auth0/auth0.verifier.js';
import { usersService } from '../../src/modules/users/users.service.js';
import { permissionsService } from '../../src/modules/permissions/permissions.service.js';
import {
  MOCK_ADMIN_USER,
  MOCK_AUTH0_USER,
  createMockBearerHeader,
} from '../helpers/mock-auth0.js';
import { SYSTEM_ROLES } from '../../src/common/constants/roles.constants.js';
import { PERMISSIONS } from '../../src/common/constants/permissions.constants.js';
import type { AppContext } from '../../src/app.js';

vi.mock('../../src/integrations/auth0/auth0.verifier.js', () => ({
  verifyAccessToken: vi.fn(),
}));

vi.mock('../../src/modules/users/users.service.js', () => ({
  usersService: {
    syncAuth0User: vi.fn(),
  },
}));

vi.mock('../../src/modules/permissions/permissions.service.js', () => ({
  permissionsService: {
    getPermissions: vi.fn(),
    getRolePermissions: vi.fn(),
    updateRolePermissions: vi.fn(),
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

describe('Permissions Integration Tests', () => {
  let app: Hono<AppContext>;

  beforeAll(() => {
    app = getTestApp();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /api/v1/permissions', () => {
    it('returns all permissions when caller has roles:read permission', async () => {
      vi.mocked(verifyAccessToken).mockResolvedValueOnce({ user: MOCK_ADMIN_USER } as any);
      vi.mocked(usersService.syncAuth0User).mockResolvedValueOnce({
        id: 'usr-admin',
        auth0UserId: MOCK_ADMIN_USER.sub,
        email: 'admin@example.com',
        isActive: true,
        isBlocked: false,
        roles: [SYSTEM_ROLES.ADMIN],
        permissions: [PERMISSIONS.ROLES_READ],
      });

      vi.mocked(permissionsService.getPermissions).mockResolvedValueOnce([
        {
          id: 'perm-1',
          name: PERMISSIONS.USERS_READ,
          description: 'View users',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ]);

      const res = await app.request('/api/v1/permissions', {
        headers: createMockBearerHeader('admin-token'),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data.length).toBe(1);
      expect(body.data[0].name).toBe(PERMISSIONS.USERS_READ);
    });
  });
});
