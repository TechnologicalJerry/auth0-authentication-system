import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';
import type { Hono } from 'hono';
import { getTestApp } from '../helpers/test-app.js';
import { verifyAccessToken } from '../../src/integrations/auth0/auth0.verifier.js';
import { usersService } from '../../src/modules/users/users.service.js';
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

describe('Security: Authentication Bypass Defense', () => {
  let app: Hono<AppContext>;

  beforeAll(() => {
    app = getTestApp();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects requests with missing Authorization header', async () => {
    const res = await app.request('/api/v1/auth/me');

    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.error.code).toBe('AUTHENTICATION_REQUIRED');
  });

  it('rejects requests with Basic authentication scheme', async () => {
    const res = await app.request('/api/v1/auth/me', {
      headers: { authorization: 'Basic dXNlcjpwYXNz' },
    });

    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.error.code).toBe('INVALID_TOKEN_FORMAT');
  });

  it('rejects requests with an expired token', async () => {
    vi.mocked(verifyAccessToken).mockRejectedValueOnce(
      new AppError('Token has expired', HTTP_STATUS.UNAUTHORIZED, ErrorCode.TOKEN_EXPIRED),
    );

    const res = await app.request('/api/v1/auth/me', {
      headers: { authorization: 'Bearer expired.token' },
    });

    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.error.code).toBe('TOKEN_EXPIRED');
  });

  it('rejects deactivated application users immediately', async () => {
    vi.mocked(verifyAccessToken).mockResolvedValueOnce({
      user: {
        sub: 'auth0|deactivated',
        issuer: 'https://dev-example.us.auth0.com/',
        audience: 'https://api.auth0-auth-system.local',
        scopes: [],
        permissions: [],
        roles: [],
        claims: {},
      },
    } as any);

    vi.mocked(usersService.syncAuth0User).mockRejectedValueOnce(
      new AppError('Account is deactivated', HTTP_STATUS.FORBIDDEN, ErrorCode.USER_INACTIVE),
    );

    const res = await app.request('/api/v1/auth/me', {
      headers: { authorization: 'Bearer valid.token.for.deactivated.user' },
    });

    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.error.code).toBe('USER_INACTIVE');
  });
});
