import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';
import { createTestApp } from '../helpers/test-app.js';
import { Auth0Service } from '../../src/integrations/auth0/auth0.service.js';
import { UsersService } from '../../src/modules/users/users.service.js';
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

describe('Users Integration Tests', () => {
  let app: INestApplication;
  const mockAuth0Service = { verifyToken: vi.fn() };
  const mockUsersService = {
    syncAuth0User: vi.fn(),
    getProfileByAuth0Id: vi.fn(),
    updateProfileByAuth0Id: vi.fn(),
    getUsers: vi.fn(),
    getUserById: vi.fn(),
    updateUserStatus: vi.fn(),
  };

  beforeAll(async () => {
    app = await createTestApp({
      customizeBuilder: (builder) =>
        builder
          .overrideProvider(Auth0Service)
          .useValue(mockAuth0Service)
          .overrideProvider(UsersService)
          .useValue(mockUsersService),
    });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/v1/users/me returns authenticated user profile', async () => {
    mockAuth0Service.verifyToken.mockResolvedValueOnce({ user: MOCK_AUTH0_USER });
    mockUsersService.syncAuth0User.mockResolvedValueOnce(MOCK_USER_CONTEXT);
    mockUsersService.getProfileByAuth0Id.mockResolvedValueOnce({
      id: MOCK_USER_CONTEXT.id,
      email: MOCK_USER_CONTEXT.email,
      roles: MOCK_USER_CONTEXT.roles,
    });

    const res = await request(app.getHttpServer())
      .get('/api/v1/users/me')
      .set(createMockBearerHeader())
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.email).toBe('testuser@example.com');
  });

  it('PATCH /api/v1/users/me validates payload and updates profile', async () => {
    mockAuth0Service.verifyToken.mockResolvedValueOnce({ user: MOCK_AUTH0_USER });
    mockUsersService.syncAuth0User.mockResolvedValueOnce(MOCK_USER_CONTEXT);
    mockUsersService.updateProfileByAuth0Id.mockResolvedValueOnce({
      id: MOCK_USER_CONTEXT.id,
      displayName: 'Updated Tester',
    });

    const res = await request(app.getHttpServer())
      .patch('/api/v1/users/me')
      .set(createMockBearerHeader())
      .send({ displayName: 'Updated Tester' })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.displayName).toBe('Updated Tester');
  });

  it('GET /api/v1/users denies regular users without users:read permission', async () => {
    mockAuth0Service.verifyToken.mockResolvedValueOnce({ user: MOCK_AUTH0_USER });
    mockUsersService.syncAuth0User.mockResolvedValueOnce({
      ...MOCK_USER_CONTEXT,
      permissions: [],
    });

    const res = await request(app.getHttpServer())
      .get('/api/v1/users')
      .set(createMockBearerHeader())
      .expect(403);

    expect(res.body.errorCode).toBe('INSUFFICIENT_PERMISSIONS');
  });

  it('GET /api/v1/users allows ADMIN to query paginated user directory', async () => {
    mockAuth0Service.verifyToken.mockResolvedValueOnce({ user: MOCK_ADMIN_USER });
    mockUsersService.syncAuth0User.mockResolvedValueOnce(MOCK_ADMIN_CONTEXT);
    mockUsersService.getUsers.mockResolvedValueOnce({
      data: [{ id: MOCK_USER_CONTEXT.id, email: 'testuser@example.com' }],
      pagination: { total: 1, page: 1, limit: 20, totalPages: 1 },
    });

    const res = await request(app.getHttpServer())
      .get('/api/v1/users')
      .set(createMockBearerHeader('admin-token'))
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.data).toHaveLength(1);
    expect(res.body.data.pagination.total).toBe(1);
  });
});
