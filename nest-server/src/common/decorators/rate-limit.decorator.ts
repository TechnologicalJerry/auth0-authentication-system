import { SetMetadata } from '@nestjs/common';

export const RATE_LIMIT_KEY = 'rate_limit';

export interface RateLimitMetadata {
  name: string;
  limit: number;
  windowMs: number;
}

export const RateLimit = (options: RateLimitMetadata) =>
  SetMetadata(RATE_LIMIT_KEY, options);
