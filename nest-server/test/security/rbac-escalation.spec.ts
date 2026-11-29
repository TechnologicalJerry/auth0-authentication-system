import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';
import { createTestApp } from '../helpers/test-app.js';
import { Auth0Service } from '../../src/integrations/auth0/auth0.service.js';
import { UsersService } from '../../src/modules/users/users.service.js';
import { RolesService } from '../../src/modules/roles/roles.service.js';
import {
  MOCK_AUTH0_USER,
  MOCK_ADMIN_USER,
  MOCK_USER_CONTEXT,
  MOCK_ADMIN_CONTEXT,
  createMockBearerHeader,
} from '../helpers/mock-auth0.js';
import { SYSTEM_ROLES } from '../../src/common/constants/roles.constants.js';
import { AppError } from '../../src/common/utils/app-error.util.js';
import { HTTP_STATUS } from '../../src/common/constants/http-status.constants.js';
import { ErrorCode } from '../../src/common/enums/error-code.enum.js';

vi.mock('../../src/infrastructure/redis/redis.service.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/infrastructure/redis/redis.service.js')>();
  return {
    ...actual,
    redisService: {
      consumeRateLimit: vi.fn().mockResolvedValue({
        allowed: true,
        limit: 100,
        remaining: 99,
        resetTimeMs: Date.now() + 60000,
        retryAfterSeconds: 0,
      }),
    },
  };
});

describe('Security: RBAC Escalation & Tampering Defense', () => {
  let app: INestApplication;
  const mockAuth0Service = { verifyToken: vi.fn() };
  const mockUsersService = { syncAuth0User: vi.fn() };
  const mockRolesService = {
    assignRoleToUser: vi.fn(),
    deleteRole: vi.fn(),
  };

  beforeAll(async () => {
    app = await createTestApp({
      customizeBuilder: (builder) =>
        builder
          .overrideProvider(Auth0Service)
          .useValue(mockAuth0Service)
          .overrideProvider(UsersService)
          .useValue(mockUsersService)
          .overrideProvider(RolesService)
          .useValue(mockRolesService),
    });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('prevents standard users from deleting roles', async () => {
    mockAuth0Service.verifyToken.mockResolvedValueOnce({ user: MOCK_AUTH0_USER });
    mockUsersService.syncAuth0User.mockResolvedValueOnce({
      ...MOCK_USER_CONTEXT,
      roles: [SYSTEM_ROLES.USER],
      permissions: [],
    });

    const res = await request(app.getHttpServer())
      .delete('/api/v1/roles/55555555-5555-4555-8555-555555555555')
      .set(createMockBearerHeader())
      .expect(403);

    expect(res.body.success).toBe(false);
    expect(res.body.errorCode).toBe('INSUFFICIENT_PERMISSIONS');
  });

  it('blocks non-SUPER_ADMIN admins from assigning the SUPER_ADMIN role', async () => {
    const userId = '11111111-1111-4111-8111-111111111111';
    const superAdminRoleId = '99999999-9999-4999-8999-999999999999';

    mockAuth0Service.verifyToken.mockResolvedValueOnce({ user: MOCK_ADMIN_USER });
    mockUsersService.syncAuth0User.mockResolvedValueOnce(MOCK_ADMIN_CONTEXT);
    mockRolesService.assignRoleToUser.mockRejectedValueOnce(
      new AppError(
        'Only a SUPER_ADMIN can assign the SUPER_ADMIN role',
        HTTP_STATUS.FORBIDDEN,
        ErrorCode.SUPER_ADMIN_ASSIGNMENT_DENIED,
      ),
    );

    const res = await request(app.getHttpServer())
      .post(`/api/v1/users/${userId}/roles`)
      .set(createMockBearerHeader('admin-token'))
      .send({ roleId: superAdminRoleId })
      .expect(403);

    expect(res.body.success).toBe(false);
    expect(res.body.errorCode).toBe('SUPER_ADMIN_ASSIGNMENT_DENIED');
  });
});
