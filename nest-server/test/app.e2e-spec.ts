import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { createTestApp } from './helpers/test-app.js';

vi.mock('../src/infrastructure/redis/redis.service.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/infrastructure/redis/redis.service.js')>();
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

describe('AppController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/ (GET) returns application operational status', async () => {
    const res = await request(app.getHttpServer()).get('/').expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data).toMatchObject({
      name: 'nest-server',
      status: 'operational',
    });
  });
});
