import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';
import { createTestApp } from '../helpers/test-app.js';
import { Auth0Service } from '../../src/integrations/auth0/auth0.service.js';
import { UsersService } from '../../src/modules/users/users.service.js';
import { AdminService } from '../../src/modules/admin/admin.service.js';
import {
  MOCK_AUTH0_USER,
  MOCK_ADMIN_USER,
  MOCK_USER_CONTEXT,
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

describe('Admin Integration Tests', () => {
  let app: INestApplication;
  const mockAuth0Service = { verifyToken: vi.fn() };
  const mockUsersService = { syncAuth0User: vi.fn() };
  const mockAdminService = {
    getDashboardStatistics: vi.fn(),
    getUserStatistics: vi.fn(),
    getRoleStatistics: vi.fn(),
  };

  beforeAll(async () => {
    app = await createTestApp({
      customizeBuilder: (builder) =>
        builder
          .overrideProvider(Auth0Service)
          .useValue(mockAuth0Service)
          .overrideProvider(UsersService)
          .useValue(mockUsersService)
          .overrideProvider(AdminService)
          .useValue(mockAdminService),
    });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/v1/admin/dashboard blocks non-admin roles', async () => {
    mockAuth0Service.verifyToken.mockResolvedValueOnce({ user: MOCK_AUTH0_USER });
    mockUsersService.syncAuth0User.mockResolvedValueOnce(MOCK_USER_CONTEXT);

    const res = await request(app.getHttpServer())
      .get('/api/v1/admin/dashboard')
      .set(createMockBearerHeader())
      .expect(403);

    expect(res.body.errorCode).toBe('INSUFFICIENT_ROLE');
  });

  it('GET /api/v1/admin/dashboard returns overview metrics for ADMIN', async () => {
    mockAuth0Service.verifyToken.mockResolvedValueOnce({ user: MOCK_ADMIN_USER });
    mockUsersService.syncAuth0User.mockResolvedValueOnce(MOCK_ADMIN_CONTEXT);
    mockAdminService.getDashboardStatistics.mockResolvedValueOnce({
      overview: {
        totalUsers: 25,
        activeUsers: 23,
        blockedUsers: 1,
        totalRoles: 5,
        totalPermissions: 13,
      },
      usersRecent: 4,
      systemHealth: { status: 'healthy', uptime: 120, timestamp: new Date().toISOString() },
    });

    const res = await request(app.getHttpServer())
      .get('/api/v1/admin/dashboard')
      .set(createMockBearerHeader('admin-token'))
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.overview.totalUsers).toBe(25);
  });
});
