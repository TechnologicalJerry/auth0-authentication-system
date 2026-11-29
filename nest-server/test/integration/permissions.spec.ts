import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';
import { createTestApp } from '../helpers/test-app.js';
import { Auth0Service } from '../../src/integrations/auth0/auth0.service.js';
import { UsersService } from '../../src/modules/users/users.service.js';
import { PermissionsService } from '../../src/modules/permissions/permissions.service.js';
import {
  MOCK_ADMIN_USER,
  MOCK_ADMIN_CONTEXT,
  createMockBearerHeader,
} from '../helpers/mock-auth0.js';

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

describe('Permissions Integration Tests', () => {
  let app: INestApplication;
  const mockAuth0Service = { verifyToken: vi.fn() };
  const mockUsersService = { syncAuth0User: vi.fn() };
  const mockPermissionsService = {
    getPermissions: vi.fn(),
    getRolePermissions: vi.fn(),
    updateRolePermissions: vi.fn(),
  };

  beforeAll(async () => {
    app = await createTestApp({
      customizeBuilder: (builder) =>
        builder
          .overrideProvider(Auth0Service)
          .useValue(mockAuth0Service)
          .overrideProvider(UsersService)
          .useValue(mockUsersService)
          .overrideProvider(PermissionsService)
          .useValue(mockPermissionsService),
    });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/v1/permissions returns catalog of permissions', async () => {
    mockAuth0Service.verifyToken.mockResolvedValueOnce({ user: MOCK_ADMIN_USER });
    mockUsersService.syncAuth0User.mockResolvedValueOnce(MOCK_ADMIN_CONTEXT);
    mockPermissionsService.getPermissions.mockResolvedValueOnce([
      { id: 'p1', name: 'users:read', description: 'Read users' },
    ]);

    const res = await request(app.getHttpServer())
      .get('/api/v1/permissions')
      .set(createMockBearerHeader('admin-token'))
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].name).toBe('users:read');
  });

  it('PUT /api/v1/roles/:id/permissions updates permissions assigned to role', async () => {
    const roleId = '55555555-5555-4555-8555-555555555555';
    const permId = '66666666-6666-4666-8666-666666666666';

    mockAuth0Service.verifyToken.mockResolvedValueOnce({ user: MOCK_ADMIN_USER });
    mockUsersService.syncAuth0User.mockResolvedValueOnce(MOCK_ADMIN_CONTEXT);
    mockPermissionsService.updateRolePermissions.mockResolvedValueOnce({
      roleId,
      roleName: 'MANAGER',
      permissions: [{ id: permId, name: 'users:read' }],
    });

    const res = await request(app.getHttpServer())
      .put(`/api/v1/roles/${roleId}/permissions`)
      .set(createMockBearerHeader('admin-token'))
      .send({ permissionIds: [permId] })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.roleId).toBe(roleId);
    expect(res.body.data.permissions).toHaveLength(1);
  });
});
