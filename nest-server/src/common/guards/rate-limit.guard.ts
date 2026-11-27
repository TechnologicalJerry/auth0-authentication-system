import {
  Injectable,
  CanActivate,
  ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { RedisService } from '../../infrastructure/redis/redis.service.js';
import { REDIS_KEYS } from '../../infrastructure/redis/redis.constants.js';
import { appConfig } from '../../config/app.config.js';
import {
  RATE_LIMIT_KEY,
  type RateLimitMetadata,
} from '../decorators/rate-limit.decorator.js';
import { AppError } from '../utils/app-error.util.js';
import { HTTP_STATUS } from '../constants/http-status.constants.js';
import { ErrorCode } from '../enums/error-code.enum.js';
import { logger } from '../../services/logger.service.js';

@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly redisService: RedisService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const rateLimitConfig = this.reflector.getAllAndOverride<RateLimitMetadata>(
      RATE_LIMIT_KEY,
      [context.getHandler(), context.getClass()],
    );

    const name = rateLimitConfig?.name ?? 'global';
    const limit = rateLimitConfig?.limit ?? appConfig.rateLimit.maxRequests;
    const windowMs = rateLimitConfig?.windowMs ?? appConfig.rateLimit.windowMs;

    const httpContext = context.switchToHttp();
    const req = httpContext.getRequest<Request>();
    const res = httpContext.getResponse<Response>();

    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const rateLimitKey = `${REDIS_KEYS.RATE_LIMIT_PREFIX}${name}:${clientIp}`;

    const result = await this.redisService.consumeRateLimit(rateLimitKey, limit, windowMs);

    // Set standard IETF rate-limit headers
    res.setHeader('RateLimit-Limit', result.limit.toString());
    res.setHeader('RateLimit-Remaining', result.remaining.toString());
    res.setHeader('RateLimit-Reset', Math.ceil(result.resetTimeMs / 1000).toString());

    if (!result.allowed) {
      res.setHeader('Retry-After', result.retryAfterSeconds.toString());
      logger.warn(
        {
          limiter: name,
          ip: clientIp,
          path: req.originalUrl,
          retryAfter: result.retryAfterSeconds,
        },
        'Rate limit exceeded in RateLimitGuard',
      );

      throw new AppError(
        'Too many requests. Please try again later.',
        HTTP_STATUS.TOO_MANY_REQUESTS,
        ErrorCode.RATE_LIMIT_EXCEEDED,
        { retryAfterSeconds: result.retryAfterSeconds },
      );
    }

    return true;
  }
}
