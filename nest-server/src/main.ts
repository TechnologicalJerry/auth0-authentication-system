import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import type { Request, Response } from 'express';
import { AppModule } from './app.module.js';
import { appConfig } from './config/app.config.js';
import { AllExceptionsFilter } from './common/filters/http-exception.filter.js';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor.js';
import { TransformInterceptor } from './common/interceptors/transform.interceptor.js';
import { openApiSpec } from './docs/openapi.spec.js';
import { logger } from './services/logger.service.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: ['error', 'warn'],
  });

  // 1. Security Headers (Helmet) & CORS
  app.use(helmet());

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

  // 2. OpenAPI & Swagger UI Setup
  if (appConfig.swagger.enabled) {
    const swaggerOptions = {
      customSiteTitle: 'Auth0 Authentication System API Docs — NestJS',
      customCss: '.swagger-ui .topbar { display: none }',
    };

    app.use('/openapi.json', (_req: Request, res: Response) => {
      res.setHeader('Content-Type', 'application/json');
      res.send(openApiSpec);
    });

    app.use('/api/v1/openapi.json', (_req: Request, res: Response) => {
      res.setHeader('Content-Type', 'application/json');
      res.send(openApiSpec);
    });

    app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec, swaggerOptions));
    app.use('/api/v1/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec, swaggerOptions));
  }

  // 3. Global API Prefix (excluding root probes and documentation)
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

  // 4. Global Filters & Interceptors
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(
    new LoggingInterceptor(),
    new TransformInterceptor(),
  );

  // 5. Graceful Shutdown Hooks
  app.enableShutdownHooks();

  // 6. Start Server
  await app.listen(appConfig.server.port, appConfig.server.host);

  logger.info(
    {
      port: appConfig.server.port,
      host: appConfig.server.host,
      env: appConfig.env.NODE_ENV,
      apiPrefix: appConfig.server.apiPrefix,
      appName: appConfig.server.appName,
      swaggerDocs: appConfig.swagger.enabled ? `http://${appConfig.server.host}:${appConfig.server.port}/docs` : 'disabled',
    },
    `🚀 NestJS server is running on http://${appConfig.server.host}:${appConfig.server.port}`,
  );
}

void bootstrap();
