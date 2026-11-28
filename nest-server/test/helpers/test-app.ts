import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { AppModule } from '../../src/app.module.js';
import { appConfig } from '../../src/config/app.config.js';
import { AllExceptionsFilter } from '../../src/common/filters/http-exception.filter.js';
import { TransformInterceptor } from '../../src/common/interceptors/transform.interceptor.js';
import { DatabaseService } from '../../src/database/database.service.js';
import { RedisService } from '../../src/infrastructure/redis/redis.service.js';
import { vi } from 'vitest';

export interface TestAppOptions {
  customizeBuilder?: (builder: TestingModuleBuilder) => TestingModuleBuilder;
}

/**
 * Creates and initializes a NestJS application configured identically to main.ts
 * with DatabaseService and RedisService mocked so tests run cleanly without live sockets.
 */
export async function createTestApp(options: TestAppOptions = {}): Promise<INestApplication> {
  let builder = Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(DatabaseService)
    .useValue({
      onModuleInit: vi.fn(),
      onModuleDestroy: vi.fn(),
      connect: vi.fn(),
      disconnect: vi.fn(),
      isHealthy: vi.fn().mockResolvedValue(true),
      ping: vi.fn().mockResolvedValue({ healthy: true, latencyMs: 2 }),
    })
    .overrideProvider(RedisService)
    .useValue({
      onModuleInit: vi.fn(),
      onModuleDestroy: vi.fn(),
      connect: vi.fn(),
      disconnect: vi.fn(),
      isHealthy: vi.fn().mockResolvedValue(true),
      ping: vi.fn().mockResolvedValue({ healthy: true, latencyMs: 1 }),
      get: vi.fn().mockResolvedValue(null),
      set: vi.fn().mockResolvedValue(true),
      del: vi.fn().mockResolvedValue(0),
      delByPrefix: vi.fn().mockResolvedValue(0),
      consumeRateLimit: vi.fn().mockResolvedValue({
        allowed: true,
        limit: 100,
        remaining: 99,
        resetTimeMs: Date.now() + 60000,
        retryAfterSeconds: 0,
      }),
    });

  if (options.customizeBuilder) {
    builder = options.customizeBuilder(builder);
  }

  const moduleFixture = await builder.compile();
  const app = moduleFixture.createNestApplication();

  app.setGlobalPrefix(appConfig.server.apiPrefix, {
    exclude: [
      'health',
      'health/live',
      'health/ready',
      'health/dependencies',
      'live',
      'ready',
      'docs',
      'docs/(.*)',
      'openapi.json',
      '',
    ],
  });

  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new TransformInterceptor());

  await app.init();
  return app;
}
