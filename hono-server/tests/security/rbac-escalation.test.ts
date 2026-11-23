import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';
import type { Hono } from 'hono';
import { getTestApp } from '../helpers/test-app.js';
import { verifyAccessToken } from '../../src/integrations/auth0/auth0.verifier.js';
import { usersService } from '../../src/modules/users/users.service.js';
import { rolesService } from '../../src/modules/roles/roles.service.js';
import {
  MOCK_AUTH0_USER,
  createMockBearerHeader,
} from '../helpers/mock-auth0.js';
import { SYSTEM_ROLES } from '../../src/common/constants/roles.constants.js';
import { AppError } from '../../src/common/utils/app-error.util.js';
import { HTTP_STATUS } from '../../src/common/constants/http-status.constants.js';
import { ErrorCode } from '../../src/common/enums/error-code.enum.js';
import type { AppContext } from '../../src/app.js';

vi.mock('../../src/integrations/auth0/auth0.verifier.js', () => ({
  verifyAccessToken: vi.fn(),
}));

vi.mock('../../src/modules/users/users.service.js', () => ({
  usersService: {
    syncAuth0User: vi.fn(),
    updateProfileByAuth0Id: vi.fn(),
  },
}));

vi.mock('../../src/modules/roles/roles.service.js', () => ({
  rolesService: {
    assignRoleToUser: vi.fn(),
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

describe('Security: RBAC Escalation & Tampering Defense', () => {
  let app: Hono<AppContext>;

  beforeAll(() => {
    app = getTestApp();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('prevents standard users from deleting system roles', async () => {
    vi.mocked(verifyAccessToken).mockResolvedValueOnce({ user: MOCK_AUTH0_USER } as any);
    vi.mocked(usersService.syncAuth0User).mockResolvedValueOnce({
      id: 'usr-regular',
      auth0UserId: MOCK_AUTH0_USER.sub,
      email: 'regular@example.com',
      isActive: true,
      isBlocked: false,
      roles: [SYSTEM_ROLES.USER],
      permissions: [],
    });

    const res = await app.request('/api/v1/roles/sys-admin-role-id', {
      method: 'DELETE',
      headers: createMockBearerHeader(),
    });

    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.error.code).toBe('INSUFFICIENT_PERMISSIONS');
  });

  it('protects SUPER_ADMIN role assignment from non-super-admins', async () => {
    vi.mocked(verifyAccessToken).mockResolvedValueOnce({
      user: { ...MOCK_AUTH0_USER, roles: [SYSTEM_ROLES.ADMIN] },
    } as any);

    vi.mocked(usersService.syncAuth0User).mockResolvedValueOnce({
      id: 'usr-admin',
      auth0UserId: MOCK_AUTH0_USER.sub,
      email: 'admin@example.com',
      isActive: true,
      isBlocked: false,
      roles: [SYSTEM_ROLES.ADMIN],
      permissions: ['roles:assign'],
    });

    vi.mocked(rolesService.assignRoleToUser).mockRejectedValueOnce(
      new AppError(
        'Only SUPER_ADMIN can assign SUPER_ADMIN role',
        HTTP_STATUS.FORBIDDEN,
        ErrorCode.SUPER_ADMIN_ASSIGNMENT_DENIED,
      ),
    );

    const res = await app.request('/api/v1/roles/super-admin-role-id/assign', {
      method: 'POST',
      headers: {
        ...createMockBearerHeader('admin-token'),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ userId: '00000000-0000-0000-0000-000000000001' }),
    });

    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.error.code).toBe('SUPER_ADMIN_ASSIGNMENT_DENIED');
  });
});
