import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';
import type { Hono } from 'hono';
import { getTestApp } from '../helpers/test-app.js';
import { verifyAccessToken } from '../../src/integrations/auth0/auth0.verifier.js';
import { usersService } from '../../src/modules/users/users.service.js';
import { adminService } from '../../src/modules/admin/admin.service.js';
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

vi.mock('../../src/modules/admin/admin.service.js', () => ({
  adminService: {
    getDashboardMetrics: vi.fn(),
    getUserStatistics: vi.fn(),
    getRoleStatistics: vi.fn(),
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

describe('Admin Integration Tests', () => {
  let app: Hono<AppContext>;

  beforeAll(() => {
    app = getTestApp();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /api/v1/admin/dashboard', () => {
    it('denies access if caller lacks dashboard:read permission', async () => {
      vi.mocked(verifyAccessToken).mockResolvedValueOnce({ user: MOCK_AUTH0_USER } as any);
      vi.mocked(usersService.syncAuth0User).mockResolvedValueOnce({
        id: 'usr-user',
        auth0UserId: MOCK_AUTH0_USER.sub,
        email: 'user@example.com',
        isActive: true,
        isBlocked: false,
        roles: [SYSTEM_ROLES.USER],
        permissions: ['users:read'],
      });

      const res = await app.request('/api/v1/admin/dashboard', {
        headers: createMockBearerHeader(),
      });

      expect(res.status).toBe(403);
      const body = await res.json();
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('INSUFFICIENT_PERMISSIONS');
    });

    it('returns dashboard metrics for administrator with dashboard:read permission', async () => {
      vi.mocked(verifyAccessToken).mockResolvedValueOnce({ user: MOCK_ADMIN_USER } as any);
      vi.mocked(usersService.syncAuth0User).mockResolvedValueOnce({
        id: 'usr-admin',
        auth0UserId: MOCK_ADMIN_USER.sub,
        email: 'admin@example.com',
        isActive: true,
        isBlocked: false,
        roles: [SYSTEM_ROLES.ADMIN],
        permissions: [PERMISSIONS.DASHBOARD_READ],
      });

      vi.mocked(adminService.getDashboardMetrics).mockResolvedValueOnce({
        users: { total: 100, active: 95, blocked: 5 },
        roles: { total: 5, systemRoles: 5, customRoles: 0 },
        permissions: { total: 13 },
        system: { uptimeSeconds: 100, memoryUsage: {} as any },
      });

      const res = await app.request('/api/v1/admin/dashboard', {
        headers: createMockBearerHeader('admin-token'),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data.users.total).toBe(100);
    });
  });
});
