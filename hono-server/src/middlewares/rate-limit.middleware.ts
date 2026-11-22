import type { Context, Next, MiddlewareHandler } from 'hono';
import { redisService } from '../infrastructure/redis/redis.service.js';
import { REDIS_KEYS } from '../infrastructure/redis/redis.constants.js';
import { appConfig } from '../config/app.config.js';
import { AppError } from '../common/utils/app-error.util.js';
import { HTTP_STATUS } from '../common/constants/http-status.constants.js';
import { ErrorCode } from '../common/enums/error-code.enum.js';
import { logger } from '../services/logger.service.js';
import type { AppVariables } from '../common/types/index.js';

export interface RateLimiterOptions {
  name: string;
  windowMs: number;
  maxRequests: number;
  keyGenerator?: (c: Context<{ Variables: AppVariables }>) => string;
}

export function getClientIp(c: Context<{ Variables: AppVariables }>): string {
  if (appConfig.security.trustProxy) {
    const forwarded = c.req.header('x-forwarded-for');
    if (forwarded) {
      const first = forwarded.split(',')[0]?.trim();
      if (first) return first;
    }
    const realIp = c.req.header('x-real-ip');
    if (realIp) return realIp.trim();
  }
  return '127.0.0.1';
}

/**
 * Creates a Hono rate-limiting middleware backed by Redis.
 * Sets standard IETF rate-limit headers.
 */
export function createRateLimiter(options: RateLimiterOptions): MiddlewareHandler<{ Variables: AppVariables }> {
  const { name, windowMs, maxRequests, keyGenerator } = options;

  return async (c: Context<{ Variables: AppVariables }>, next: Next): Promise<Response | void> => {
    const clientIdentifier = keyGenerator ? keyGenerator(c) : getClientIp(c);
    const rateLimitKey = `${REDIS_KEYS.RATE_LIMIT_PREFIX}${name}:${clientIdentifier}`;

    const result = await redisService.consumeRateLimit(rateLimitKey, maxRequests, windowMs);

    c.header('RateLimit-Limit', result.limit.toString());
    c.header('RateLimit-Remaining', result.remaining.toString());
    c.header('RateLimit-Reset', Math.ceil(result.resetTimeMs / 1000).toString());

    if (!result.allowed) {
      c.header('Retry-After', result.retryAfterSeconds.toString());
      logger.warn(
        {
          limiter: name,
          ip: clientIdentifier,
          path: c.req.path,
          retryAfter: result.retryAfterSeconds,
        },
        'Rate limit exceeded',
      );

      throw new AppError(
        'Too many requests. Please try again later.',
        HTTP_STATUS.TOO_MANY_REQUESTS,
        ErrorCode.RATE_LIMIT_EXCEEDED,
        { retryAfterSeconds: result.retryAfterSeconds },
      );
    }

    await next();
  };
}

/**
 * Global rate limiter: applied to all general routes.
 */
export const globalRateLimiter = createRateLimiter({
  name: 'global',
  windowMs: appConfig.rateLimit.windowMs,
  maxRequests: appConfig.rateLimit.maxRequests,
});

/**
 * Auth rate limiter: protects sensitive authentication routes against brute force.
 */
export const authRateLimiter = createRateLimiter({
  name: 'auth',
  windowMs: appConfig.rateLimit.windowMs,
  maxRequests: appConfig.rateLimit.authMaxRequests,
});

/**
 * Admin rate limiter: protects resource-intensive administrative routes.
 */
export const adminRateLimiter = createRateLimiter({
  name: 'admin',
  windowMs: appConfig.rateLimit.windowMs,
  maxRequests: appConfig.rateLimit.adminMaxRequests,
});
