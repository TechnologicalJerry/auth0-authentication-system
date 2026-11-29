import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';
import { createTestApp } from '../helpers/test-app.js';
import { Auth0Service } from '../../src/integrations/auth0/auth0.service.js';
import { UsersService } from '../../src/modules/users/users.service.js';
import { RolesService } from '../../src/modules/roles/roles.service.js';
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

describe('Roles Integration Tests', () => {
  let app: INestApplication;
  const mockAuth0Service = { verifyToken: vi.fn() };
  const mockUsersService = { syncAuth0User: vi.fn() };
  const mockRolesService = {
    getRoles: vi.fn(),
    createRole: vi.fn(),
    assignRoleToUser: vi.fn(),
    revokeRoleFromUser: vi.fn(),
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

  it('GET /api/v1/roles returns all application roles for authorized caller', async () => {
    mockAuth0Service.verifyToken.mockResolvedValueOnce({ user: MOCK_ADMIN_USER });
    mockUsersService.syncAuth0User.mockResolvedValueOnce(MOCK_ADMIN_CONTEXT);
    mockRolesService.getRoles.mockResolvedValueOnce([
      { id: 'r1', name: 'ADMIN', isSystem: true, isActive: true },
      { id: 'r2', name: 'USER', isSystem: true, isActive: true },
    ]);

    const res = await request(app.getHttpServer())
      .get('/api/v1/roles')
      .set(createMockBearerHeader('admin-token'))
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(2);
  });

  it('POST /api/v1/roles creates a custom role when payload is valid', async () => {
    mockAuth0Service.verifyToken.mockResolvedValueOnce({ user: MOCK_ADMIN_USER });
    mockUsersService.syncAuth0User.mockResolvedValueOnce(MOCK_ADMIN_CONTEXT);
    mockRolesService.createRole.mockResolvedValueOnce({
      id: '44444444-4444-4444-8444-444444444444',
      name: 'BILLING_AUDITOR',
      isSystem: false,
      isActive: true,
    });

    const res = await request(app.getHttpServer())
      .post('/api/v1/roles')
      .set(createMockBearerHeader('admin-token'))
      .send({ name: 'BILLING_AUDITOR', description: 'Read-only billing auditor' })
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('BILLING_AUDITOR');
  });

  it('POST /api/v1/users/:id/roles assigns role to target user', async () => {
    const userId = '11111111-1111-4111-8111-111111111111';
    const roleId = '55555555-5555-4555-8555-555555555555';
    mockAuth0Service.verifyToken.mockResolvedValueOnce({ user: MOCK_ADMIN_USER });
    mockUsersService.syncAuth0User.mockResolvedValueOnce(MOCK_ADMIN_CONTEXT);
    mockRolesService.assignRoleToUser.mockResolvedValueOnce({
      userId,
      roleId,
      roleName: 'MANAGER',
      assignedAt: new Date().toISOString(),
    });

    const res = await request(app.getHttpServer())
      .post(`/api/v1/users/${userId}/roles`)
      .set(createMockBearerHeader('admin-token'))
      .send({ roleId })
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.data.roleName).toBe('MANAGER');
  });
});
