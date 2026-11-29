import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';
import { createTestApp } from '../helpers/test-app.js';
import { redisService } from '../../src/infrastructure/redis/redis.service.js';

vi.mock('../../src/infrastructure/redis/redis.service.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/infrastructure/redis/redis.service.js')>();
  return {
    ...actual,
    redisService: {
      consumeRateLimit: vi.fn(),
    },
  };
});

describe('Security: Distributed Rate Limiting Defense', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects traffic with HTTP 429 and Retry-After header when quota is exhausted', async () => {
    vi.mocked(redisService.consumeRateLimit).mockResolvedValueOnce({
      allowed: false,
      limit: 100,
      remaining: 0,
      resetTimeMs: Date.now() + 45000,
      retryAfterSeconds: 45,
    });

    const res = await request(app.getHttpServer()).get('/health').expect(429);

    expect(res.headers['retry-after']).toBe('45');
    expect(res.headers['ratelimit-remaining']).toBe('0');
    expect(res.body.success).toBe(false);
    expect(res.body.errorCode).toBe('RATE_LIMIT_EXCEEDED');
  });
});
