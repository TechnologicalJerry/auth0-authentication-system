import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';
import { createTestApp } from '../helpers/test-app.js';
import { Auth0Service } from '../../src/integrations/auth0/auth0.service.js';
import { UsersService } from '../../src/modules/users/users.service.js';
import {
  MOCK_AUTH0_USER,
  MOCK_USER_CONTEXT,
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

describe('Auth Integration Tests', () => {
  let app: INestApplication;
  const mockAuth0Service = { verifyToken: vi.fn() };
  const mockUsersService = { syncAuth0User: vi.fn() };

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

  describe('GET /api/v1/auth/status', () => {
    it('returns Auth0 configuration status without authentication', async () => {
      const res = await request(app.getHttpServer()).get('/api/v1/auth/status').expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toMatchObject({
        configured: true,
        domain: expect.any(String),
        audience: expect.any(String),
        issuer: expect.any(String),
      });
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('returns 401 when Authorization header is missing', async () => {
      const res = await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);

      expect(res.body.success).toBe(false);
      expect(res.body.errorCode).toBe('AUTHENTICATION_REQUIRED');
    });

    it('returns verified caller claims when Bearer token is valid', async () => {
      mockAuth0Service.verifyToken.mockResolvedValueOnce({ user: MOCK_AUTH0_USER });
      mockUsersService.syncAuth0User.mockResolvedValueOnce(MOCK_USER_CONTEXT);

      const res = await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set(createMockBearerHeader())
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.user.sub).toBe(MOCK_AUTH0_USER.sub);
    });
  });
});
