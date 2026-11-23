import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Context } from 'hono';
import { createRateLimiter } from '../../../src/middlewares/rate-limit.middleware.js';
import { redisService } from '../../../src/infrastructure/redis/redis.service.js';
import { AppError } from '../../../src/common/utils/app-error.util.js';
import { ErrorCode } from '../../../src/common/enums/error-code.enum.js';

vi.mock('../../../src/infrastructure/redis/redis.service.js', () => ({
  redisService: {
    consumeRateLimit: vi.fn(),
  },
}));

vi.mock('../../../src/services/logger.service.js', () => ({
  logger: {
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

describe('rate-limit.middleware', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('allows request within limit and sets RateLimit headers', async () => {
    const limiter = createRateLimiter({
      name: 'test',
      windowMs: 60000,
      maxRequests: 10,
    });

    vi.mocked(redisService.consumeRateLimit).mockResolvedValueOnce({
      allowed: true,
      limit: 10,
      remaining: 9,
      resetTimeMs: Date.now() + 60000,
      retryAfterSeconds: 0,
    });

    const c = {
      req: { header: vi.fn().mockReturnValue(undefined), path: '/test' },
      header: vi.fn(),
    } as unknown as Context;
    const next = vi.fn();

    await limiter(c, next);

    expect(c.header).toHaveBeenCalledWith('RateLimit-Limit', '10');
    expect(c.header).toHaveBeenCalledWith('RateLimit-Remaining', '9');
    expect(next).toHaveBeenCalled();
  });

  it('throws RATE_LIMIT_EXCEEDED and sets Retry-After when limit exceeded', async () => {
    const limiter = createRateLimiter({
      name: 'test',
      windowMs: 60000,
      maxRequests: 10,
    });

    vi.mocked(redisService.consumeRateLimit).mockResolvedValueOnce({
      allowed: false,
      limit: 10,
      remaining: 0,
      resetTimeMs: Date.now() + 30000,
      retryAfterSeconds: 30,
    });

    const c = {
      req: { header: vi.fn().mockReturnValue(undefined), path: '/test' },
      header: vi.fn(),
    } as unknown as Context;
    const next = vi.fn();

    await expect(limiter(c, next)).rejects.toThrowError(
      expect.objectContaining({ code: ErrorCode.RATE_LIMIT_EXCEEDED }),
    );
    expect(c.header).toHaveBeenCalledWith('Retry-After', '30');
    expect(next).not.toHaveBeenCalled();
  });
});
