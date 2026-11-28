import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { RateLimitGuard } from '../../../src/common/guards/rate-limit.guard.js';
import type { RedisService } from '../../../src/infrastructure/redis/redis.service.js';
import { ErrorCode } from '../../../src/common/enums/error-code.enum.js';

describe('RateLimitGuard', () => {
  let guard: RateLimitGuard;
  let mockReflector: { getAllAndOverride: ReturnType<typeof vi.fn> };
  let mockRedisService: { consumeRateLimit: ReturnType<typeof vi.fn> };
  let mockRes: { setHeader: ReturnType<typeof vi.fn> };

  function createContext(): ExecutionContext {
    mockRes = { setHeader: vi.fn() };
    const req = {
      ip: '127.0.0.1',
      originalUrl: '/api/v1/users',
      socket: { remoteAddress: '127.0.0.1' },
    };
    return {
      getHandler: () => vi.fn(),
      getClass: () => vi.fn(),
      switchToHttp: () => ({
        getRequest: () => req,
        getResponse: () => mockRes,
      }),
    } as unknown as ExecutionContext;
  }

  beforeEach(() => {
    mockReflector = { getAllAndOverride: vi.fn().mockReturnValue({ name: 'test', limit: 10, windowMs: 60000 }) };
    mockRedisService = { consumeRateLimit: vi.fn() };
    guard = new RateLimitGuard(
      mockReflector as unknown as Reflector,
      mockRedisService as unknown as RedisService,
    );
  });

  it('sets IETF RateLimit headers and permits request when under quota', async () => {
    mockRedisService.consumeRateLimit.mockResolvedValueOnce({
      allowed: true,
      limit: 10,
      remaining: 9,
      resetTimeMs: Date.now() + 60000,
      retryAfterSeconds: 0,
    });

    const allowed = await guard.canActivate(createContext());

    expect(allowed).toBe(true);
    expect(mockRes.setHeader).toHaveBeenCalledWith('RateLimit-Limit', '10');
    expect(mockRes.setHeader).toHaveBeenCalledWith('RateLimit-Remaining', '9');
  });

  it('sets Retry-After header and throws RATE_LIMIT_EXCEEDED when limit is reached', async () => {
    mockRedisService.consumeRateLimit.mockResolvedValueOnce({
      allowed: false,
      limit: 10,
      remaining: 0,
      resetTimeMs: Date.now() + 42000,
      retryAfterSeconds: 42,
    });

    try {
      await guard.canActivate(createContext());
      expect.unreachable('Expected RateLimitGuard to throw');
    } catch (err: any) {
      expect(mockRes.setHeader).toHaveBeenCalledWith('Retry-After', '42');
      expect(err.code).toBe(ErrorCode.RATE_LIMIT_EXCEEDED);
      expect(err.statusCode).toBe(429);
    }
  });
});
