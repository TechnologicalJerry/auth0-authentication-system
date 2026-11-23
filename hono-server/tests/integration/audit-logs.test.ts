import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';
import type { Hono } from 'hono';
import { getTestApp } from '../helpers/test-app.js';
import { verifyAccessToken } from '../../src/integrations/auth0/auth0.verifier.js';
import { usersService } from '../../src/modules/users/users.service.js';
import { auditLogsService } from '../../src/modules/audit-logs/audit-logs.service.js';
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

vi.mock('../../src/modules/audit-logs/audit-logs.service.js', () => ({
  auditLogsService: {
    getAuditLogs: vi.fn(),
    getAuditLogById: vi.fn(),
  },
}));

vi.mock('../../src/infrastructure/redis/redis.service.js', () => ({
  redisService: {
    consumeRateLimit: vi.fn().mockResolvedValue({
      allowed: true,
      remaining: 29,
      limit: 30,
      resetTimeMs: 60000,
      retryAfterSeconds: 0,
    }),
  },
}));

describe('Audit Logs Integration Tests', () => {
  let app: Hono<AppContext>;

  beforeAll(() => {
    app = getTestApp();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /api/v1/audit-logs', () => {
    it('denies access if caller lacks audit_logs:read permission', async () => {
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

      const res = await app.request('/api/v1/audit-logs', {
        headers: createMockBearerHeader(),
      });

      expect(res.status).toBe(403);
      const body = await res.json();
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('INSUFFICIENT_PERMISSIONS');
    });

    it('returns audit log list for user with audit_logs:read permission', async () => {
      vi.mocked(verifyAccessToken).mockResolvedValueOnce({ user: MOCK_ADMIN_USER } as any);
      vi.mocked(usersService.syncAuth0User).mockResolvedValueOnce({
        id: 'usr-admin',
        auth0UserId: MOCK_ADMIN_USER.sub,
        email: 'admin@example.com',
        isActive: true,
        isBlocked: false,
        roles: [SYSTEM_ROLES.ADMIN],
        permissions: [PERMISSIONS.AUDIT_LOGS_READ],
      });

      vi.mocked(auditLogsService.getAuditLogs).mockResolvedValueOnce({
        items: [
          {
            id: 'log-1',
            actorUserId: 'usr-admin',
            actor: null,
            action: 'USER_REGISTERED',
            resource: 'user',
            resourceId: 'usr-1',
            status: 'SUCCESS',
            ipAddress: '127.0.0.1',
            userAgent: 'test-agent',
            correlationId: 'req-1',
            metadata: null,
            createdAt: new Date().toISOString(),
          },
        ],
        pagination: { total: 1, page: 1, limit: 20, totalPages: 1 },
      });

      const res = await app.request('/api/v1/audit-logs', {
        headers: createMockBearerHeader('admin-token'),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data.length).toBe(1);
      expect(body.data[0].action).toBe('USER_REGISTERED');
    });
  });
});
