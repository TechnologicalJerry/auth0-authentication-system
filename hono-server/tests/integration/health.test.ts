import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';
import type { Hono } from 'hono';
import { getTestApp } from '../helpers/test-app.js';
import { databaseService } from '../../src/database/database.service.js';
import { redisService } from '../../src/infrastructure/redis/redis.service.js';
import type { AppContext } from '../../src/app.js';

vi.mock('../../src/database/database.service.js', () => ({
  databaseService: {
    isHealthy: vi.fn(),
    ping: vi.fn(),
  },
}));

vi.mock('../../src/infrastructure/redis/redis.service.js', () => ({
  redisService: {
    isHealthy: vi.fn(),
    ping: vi.fn(),
    consumeRateLimit: vi.fn().mockResolvedValue({
      allowed: true,
      remaining: 99,
      limit: 100,
      resetTimeMs: 60000,
      retryAfterSeconds: 0,
    }),
  },
}));

describe('Health Integration Tests', () => {
  let app: Hono<AppContext>;

  beforeAll(() => {
    app = getTestApp();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /api/v1/health', () => {
    it('returns basic health info with status 200', async () => {
      const res = await app.request('/api/v1/health');

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data.status).toBe('healthy');
      expect(body.data.appName).toBe('hono-server');
    });
  });

  describe('GET /health/live and /api/v1/health/live', () => {
    it('returns liveness state with uptime and timestamp', async () => {
      const res = await app.request('/api/v1/health/live');

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.status).toBe('live');
      expect(body.uptimeSeconds).toBeDefined();
      expect(body.memoryUsage).toBeDefined();
    });
  });

  describe('GET /health/ready and /api/v1/health/ready', () => {
    it('returns 200 ready when database is healthy', async () => {
      vi.mocked(databaseService.isHealthy).mockResolvedValueOnce(true);
      vi.mocked(redisService.isHealthy).mockResolvedValueOnce(true);

      const res = await app.request('/api/v1/health/ready');

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.ready).toBe(true);
      expect(body.status).toBe('ready');
      expect(body.components.database.status).toBe('healthy');
      expect(body.components.redis.status).toBe('healthy');
    });

    it('returns 503 not_ready when database is down', async () => {
      vi.mocked(databaseService.isHealthy).mockResolvedValueOnce(false);
      vi.mocked(redisService.isHealthy).mockResolvedValueOnce(true);

      const res = await app.request('/api/v1/health/ready');

      expect(res.status).toBe(503);
      const body = await res.json();
      expect(body.ready).toBe(false);
      expect(body.status).toBe('not_ready');
    });
  });

  describe('GET /health/dependencies', () => {
    it('returns dependencies ping metrics and latency', async () => {
      vi.mocked(databaseService.ping).mockResolvedValueOnce({ healthy: true, latencyMs: 3 });
      vi.mocked(redisService.ping).mockResolvedValueOnce({ healthy: true, latencyMs: 1 });

      const res = await app.request('/api/v1/health/dependencies');

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data.dependencies.database.latencyMs).toBe(3);
      expect(body.data.dependencies.redis.latencyMs).toBe(1);
    });
  });
});
