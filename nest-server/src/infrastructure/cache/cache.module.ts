import { Global, Module } from '@nestjs/common';
import { AuthCacheService } from './auth-cache.service.js';
import { RedisService } from '../redis/redis.service.js';
import { UsersRepository } from '../../modules/users/users.repository.js';

@Global()
@Module({
  providers: [AuthCacheService, RedisService, UsersRepository],
  exports: [AuthCacheService],
})
export class CacheModule {}
