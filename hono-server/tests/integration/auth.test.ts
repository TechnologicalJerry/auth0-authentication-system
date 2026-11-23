import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';
import type { Hono } from 'hono';
import { getTestApp } from '../helpers/test-app.js';
import { verifyAccessToken } from '../../src/integrations/auth0/auth0.verifier.js';
import { usersService } from '../../src/modules/users/users.service.js';
import { MOCK_AUTH0_USER, createMockBearerHeader } from '../helpers/mock-auth0.js';
import type { AppContext } from '../../src/app.js';

vi.mock('../../src/integrations/auth0/auth0.verifier.js', () => ({
  verifyAccessToken: vi.fn(),
}));

vi.mock('../../src/modules/users/users.service.js', () => ({
  usersService: {
    syncAuth0User: vi.fn(),
    getUserProfile: vi.fn(),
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

describe('Auth Integration Tests', () => {
  let app: Hono<AppContext>;

  beforeAll(() => {
    app = getTestApp();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /api/v1/auth/status', () => {
    it('returns Auth0 configuration status without requiring authentication', async () => {
      const res = await app.request('/api/v1/auth/status');

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data).toMatchObject({
        configured: true,
        audience: expect.any(String),
        domain: expect.any(String),
        issuer: expect.any(String),
      });
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('returns 401 when Authorization header is omitted', async () => {
      const res = await app.request('/api/v1/auth/me');

      expect(res.status).toBe(401);
      const body = await res.json();
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('AUTHENTICATION_REQUIRED');
    });

    it('returns user profile and resolved context when Bearer token is valid', async () => {
      vi.mocked(verifyAccessToken).mockResolvedValueOnce({ user: MOCK_AUTH0_USER } as any);
      vi.mocked(usersService.syncAuth0User).mockResolvedValueOnce({
        id: 'usr-1234',
        auth0UserId: MOCK_AUTH0_USER.sub,
        email: 'testuser@example.com',
        isActive: true,
        isBlocked: false,
        roles: ['USER'],
        permissions: ['users:read'],
      });

      const res = await app.request('/api/v1/auth/me', {
        headers: createMockBearerHeader(),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data.user.sub).toBe(MOCK_AUTH0_USER.sub);
      expect(body.data.context.roles).toContain('USER');
    });
  });
});
