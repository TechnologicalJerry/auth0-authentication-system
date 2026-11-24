import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';
import { createTestApp } from '../helpers/test-app.js';
import { DatabaseService } from '../../src/database/database.service.js';
import { RedisService } from '../../src/infrastructure/redis/redis.service.js';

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

describe('Health Integration Tests', () => {
  let app: INestApplication;
  const mockDatabaseService = {
    onModuleInit: vi.fn(),
    onModuleDestroy: vi.fn(),
    isHealthy: vi.fn(),
    ping: vi.fn(),
  };
  const mockRedisService = {
    onModuleInit: vi.fn(),
    onModuleDestroy: vi.fn(),
    isHealthy: vi.fn(),
    ping: vi.fn(),
  };

  beforeAll(async () => {
    app = await createTestApp({
      customizeBuilder: (builder) =>
        builder
          .overrideProvider(DatabaseService)
          .useValue(mockDatabaseService)
          .overrideProvider(RedisService)
          .useValue(mockRedisService),
    });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /health', () => {
    it('returns basic health info with status 200', async () => {
      const res = await request(app.getHttpServer()).get('/health').expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('healthy');
      expect(res.body.data.appName).toBe('nest-server');
    });
  });

  describe('GET /health/live', () => {
    it('returns liveness state with uptime and memory metrics', async () => {
      const res = await request(app.getHttpServer()).get('/health/live').expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('live');
      expect(res.body.data.uptimeSeconds).toBeDefined();
      expect(res.body.data.memoryUsage).toBeDefined();
    });
  });

  describe('GET /health/ready', () => {
    it('returns 200 ready when database and redis are healthy', async () => {
      mockDatabaseService.isHealthy.mockResolvedValueOnce(true);
      mockRedisService.isHealthy.mockResolvedValueOnce(true);

      const res = await request(app.getHttpServer()).get('/health/ready').expect(200);

      expect(res.body.ready).toBe(true);
      expect(res.body.status).toBe('ready');
      expect(res.body.components.database.status).toBe('healthy');
      expect(res.body.components.redis.status).toBe('healthy');
    });

    it('returns 503 not_ready when database is down', async () => {
      mockDatabaseService.isHealthy.mockResolvedValueOnce(false);
      mockRedisService.isHealthy.mockResolvedValueOnce(true);

      const res = await request(app.getHttpServer()).get('/health/ready').expect(503);

      expect(res.body.ready).toBe(false);
      expect(res.body.status).toBe('not_ready');
    });
  });

  describe('GET /health/dependencies', () => {
    it('returns dependencies ping metrics and latency', async () => {
      mockDatabaseService.ping.mockResolvedValueOnce({ healthy: true, latencyMs: 3 });
      mockRedisService.ping.mockResolvedValueOnce({ healthy: true, latencyMs: 1 });

      const res = await request(app.getHttpServer()).get('/health/dependencies').expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.dependencies.database.latencyMs).toBe(3);
      expect(res.body.data.dependencies.redis.latencyMs).toBe(1);
    });
  });
});
