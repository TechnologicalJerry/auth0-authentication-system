import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';
import { createTestApp } from '../helpers/test-app.js';
import { Auth0Service } from '../../src/integrations/auth0/auth0.service.js';
import { UsersService } from '../../src/modules/users/users.service.js';
import { AppError } from '../../src/common/utils/app-error.util.js';
import { HTTP_STATUS } from '../../src/common/constants/http-status.constants.js';
import { ErrorCode } from '../../src/common/enums/error-code.enum.js';
import { MOCK_AUTH0_USER } from '../helpers/mock-auth0.js';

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

describe('Security: Authentication Bypass Defense', () => {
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

  it('rejects requests missing Authorization header', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);

    expect(res.body.success).toBe(false);
    expect(res.body.errorCode).toBe('AUTHENTICATION_REQUIRED');
  });

  it('rejects requests using Basic authentication scheme', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', 'Basic dXNlcjpwYXNz')
      .expect(401);

    expect(res.body.success).toBe(false);
    expect(res.body.errorCode).toBe('INVALID_TOKEN_FORMAT');
  });

  it('rejects requests carrying an expired JWT', async () => {
    mockAuth0Service.verifyToken.mockRejectedValueOnce(
      new AppError('Access token has expired', HTTP_STATUS.UNAUTHORIZED, ErrorCode.TOKEN_EXPIRED),
    );

    const res = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer expired.jwt.token')
      .expect(401);

    expect(res.body.success).toBe(false);
    expect(res.body.errorCode).toBe('TOKEN_EXPIRED');
  });

  it('rejects deactivated users immediately at AuthGuard boundary', async () => {
    mockAuth0Service.verifyToken.mockResolvedValueOnce({ user: MOCK_AUTH0_USER });
    mockUsersService.syncAuth0User.mockRejectedValueOnce(
      new AppError('Your account has been deactivated.', HTTP_STATUS.FORBIDDEN, ErrorCode.USER_INACTIVE),
    );

    const res = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer valid.token.for.inactive.user')
      .expect(403);

    expect(res.body.success).toBe(false);
    expect(res.body.errorCode).toBe('USER_INACTIVE');
  });

  it('rejects blocked users immediately at AuthGuard boundary', async () => {
    mockAuth0Service.verifyToken.mockResolvedValueOnce({ user: MOCK_AUTH0_USER });
    mockUsersService.syncAuth0User.mockRejectedValueOnce(
      new AppError('Your account has been suspended.', HTTP_STATUS.FORBIDDEN, ErrorCode.USER_BLOCKED),
    );

    const res = await request(app.getHttpServer())
      .get('/api/v1/users/me')
      .set('Authorization', 'Bearer valid.token.for.blocked.user')
      .expect(403);

    expect(res.body.success).toBe(false);
    expect(res.body.errorCode).toBe('USER_BLOCKED');
  });
});
