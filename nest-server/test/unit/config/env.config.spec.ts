import { describe, it, expect } from 'vitest';
import { envConfig } from '../../../src/config/env.config.js';

describe('Environment Configuration (Zod Validation)', () => {
  it('loads valid default environment settings', () => {
    expect(envConfig.PORT).toBeTypeOf('number');
    expect(envConfig.PORT).toBeGreaterThan(0);
    expect(envConfig.API_PREFIX).toBe('/api/v1');
    expect(envConfig.APP_NAME).toBe('nest-server');
    expect(envConfig.AUTH0_ALGORITHMS).toBe('RS256');
  });

  it('parses ALLOWED_ORIGINS into an array of trimmed origin strings', () => {
    expect(Array.isArray(envConfig.ALLOWED_ORIGINS)).toBe(true);
    expect(envConfig.ALLOWED_ORIGINS.length).toBeGreaterThan(0);
    envConfig.ALLOWED_ORIGINS.forEach((origin) => {
      expect(origin.trim()).toBe(origin);
    });
  });

  it('provides valid Redis, rate limit, and auth cache defaults', () => {
    expect(envConfig.REDIS_PORT).toBe(6379);
    expect(envConfig.REDIS_KEY_PREFIX).toBe('auth0_nest:');
    expect(envConfig.RATE_LIMIT_WINDOW_MS).toBe(60000);
    expect(envConfig.RATE_LIMIT_MAX_REQUESTS).toBe(100);
    expect(envConfig.RATE_LIMIT_AUTH_MAX_REQUESTS).toBe(20);
    expect(envConfig.RATE_LIMIT_ADMIN_MAX_REQUESTS).toBe(60);
    expect(envConfig.AUTH_CACHE_TTL_SECONDS).toBe(300);
  });
});
