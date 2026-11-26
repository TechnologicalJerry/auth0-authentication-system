import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { appConfig } from './config/app.config.js';
import { AllExceptionsFilter } from './common/filters/http-exception.filter.js';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor.js';
import { TransformInterceptor } from './common/interceptors/transform.interceptor.js';
import { logger } from './services/logger.service.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: ['error', 'warn'],
  });

  // 1. Correlation & Security Headers / CORS
  app.enableCors({
    origin: appConfig.security.allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
    exposedHeaders: ['X-Request-ID'],
    credentials: true,
  });

  if (appConfig.security.trustProxy) {
    app.set('trust proxy', 1);
  }

  // 2. Global API Prefix (excluding root probes)
  app.setGlobalPrefix(appConfig.server.apiPrefix, {
    exclude: ['health', 'health/live', 'health/ready', 'live', 'ready', ''],
  });

  // 3. Global Filters & Interceptors
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(
    new LoggingInterceptor(),
    new TransformInterceptor(),
  );

  // 4. Graceful Shutdown Hooks
  app.enableShutdownHooks();

  // 5. Start Server
  await app.listen(appConfig.server.port, appConfig.server.host);

  logger.info(
    {
      port: appConfig.server.port,
      host: appConfig.server.host,
      env: appConfig.env.NODE_ENV,
      apiPrefix: appConfig.server.apiPrefix,
      appName: appConfig.server.appName,
    },
    `🚀 NestJS server is running on http://${appConfig.server.host}:${appConfig.server.port}`,
  );
}

void bootstrap();
