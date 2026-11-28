import { Module, type NestModule, type MiddlewareConsumer } from '@nestjs/common';
import { DatabaseModule } from './database/database.module.js';
import { RedisModule } from './infrastructure/redis/redis.module.js';
import { CacheModule } from './infrastructure/cache/cache.module.js';
import { Auth0Module } from './integrations/auth0/auth0.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { RolesModule } from './modules/roles/roles.module.js';
import { PermissionsModule } from './modules/permissions/permissions.module.js';
import { AdminModule } from './modules/admin/admin.module.js';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware.js';
import {
  globalRateLimiter,
  authRateLimiter,
  adminRateLimiter,
} from './common/middleware/rate-limit.middleware.js';

@Module({
  imports: [
    DatabaseModule,
    RedisModule,
    CacheModule,
    Auth0Module,
    AuthModule,
    HealthModule,
    UsersModule,
    RolesModule,
    PermissionsModule,
    AdminModule,
    AuditLogsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    // Correlation ID generation on all routes
    consumer.apply(RequestIdMiddleware).forRoutes('*');

    // Distributed Rate Limiters
    consumer.apply(globalRateLimiter).forRoutes('*');
    consumer.apply(authRateLimiter).forRoutes('auth/*');
    consumer.apply(adminRateLimiter).forRoutes('admin/*', 'audit-logs/*');
  }
}
