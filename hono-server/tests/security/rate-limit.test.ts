import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';
import type { Hono } from 'hono';
import { getTestApp } from '../helpers/test-app.js';
import { redisService } from '../../src/infrastructure/redis/redis.service.js';
import type { AppContext } from '../../src/app.js';

vi.mock('../../src/infrastructure/redis/redis.service.js', () => ({
  redisService: {
    consumeRateLimit: vi.fn(),
  },
}));

describe('Security: Distributed Rate Limiting Defense', () => {
  let app: Hono<AppContext>;

  beforeAll(() => {
    app = getTestApp();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects traffic with 429 when rate limit window threshold is reached', async () => {
    vi.mocked(redisService.consumeRateLimit).mockResolvedValueOnce({
      allowed: false,
      limit: 100,
      remaining: 0,
      resetTimeMs: Date.now() + 45000,
      retryAfterSeconds: 45,
    });

    const res = await app.request('/api/v1/health');

    expect(res.status).toBe(429);
    expect(res.headers.get('retry-after')).toBe('45');
    expect(res.headers.get('ratelimit-remaining')).toBe('0');
    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.error.code).toBe('RATE_LIMIT_EXCEEDED');
  });
});
