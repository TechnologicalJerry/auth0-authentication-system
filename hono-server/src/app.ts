import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { appConfig } from './config/app.config.js';
import { requestIdMiddleware, type RequestIdVariables } from './middlewares/request-id.middleware.js';
import { errorHandler, notFoundHandler } from './middlewares/error-handler.middleware.js';
import { globalRateLimiter } from './middlewares/rate-limit.middleware.js';
import { healthRoutes } from './modules/health/health.routes.js';
import { healthController } from './modules/health/health.controller.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { usersRoutes } from './modules/users/users.routes.js';
import { rolesRoutes } from './modules/roles/roles.routes.js';
import { permissionsRoutes } from './modules/permissions/permissions.routes.js';
import { adminRoutes } from './modules/admin/admin.routes.js';
import { auditLogsRoutes } from './modules/audit-logs/audit-logs.routes.js';
import { swaggerRoutes } from './docs/swagger.routes.js';
import type { AuthenticatedUser } from './integrations/auth0/auth0.types.js';
import type { CurrentUserContext } from './modules/users/users.types.js';

export type AppContext = {
  Variables: RequestIdVariables & {
    auth?: AuthenticatedUser;
    currentUser?: CurrentUserContext;
  };
};

export function createApp(): Hono<AppContext> {
  const app = new Hono<AppContext>();

  // 1. Correlation ID
  app.use('*', requestIdMiddleware);

  // 2. Security Headers (Hono built-in secureHeaders)
  app.use('*', secureHeaders({
    xFrameOptions: 'DENY',
    xContentTypeOptions: 'nosniff',
    xXssProtection: '1; mode=block',
    referrerPolicy: 'no-referrer',
  }));

  // 3. CORS Configuration
  app.use(
    '*',
    cors({
      origin: (origin) => {
        if (!origin) return appConfig.security.allowedOrigins[0] || '*';
        return appConfig.security.allowedOrigins.includes(origin) ? origin : null;
      },
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
      exposeHeaders: ['X-Request-ID', 'RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset', 'Retry-After'],
      credentials: true,
      maxAge: 86400,
    }),
  );

  // 4. Global Error Handling
  app.onError(errorHandler);
  app.notFound(notFoundHandler);

  // 5. Health & Monitoring Probes (root-level for orchestrators)
  app.get('/health', (c) => healthController.getHealth(c));
  app.get('/health/live', (c) => healthController.getLiveness(c));
  app.get('/health/ready', (c) => healthController.getReadiness(c));
  app.get('/health/dependencies', (c) => healthController.getDependencies(c));
  app.get('/live', (c) => healthController.getLiveness(c));
  app.get('/ready', (c) => healthController.getReadiness(c));

  // 6. OpenAPI / Swagger Documentation
  app.route('/', swaggerRoutes);
  app.route(appConfig.server.apiPrefix, swaggerRoutes);

  // 7. Apply Global Rate Limiting to domain API routes
  app.use(`${appConfig.server.apiPrefix}/*`, globalRateLimiter);

  // 8. API Prefixed Domain Modules
  app.route(`${appConfig.server.apiPrefix}/health`, healthRoutes);
  app.route(`${appConfig.server.apiPrefix}/auth`, authRoutes);
  app.route(`${appConfig.server.apiPrefix}/users`, usersRoutes);
  app.route(`${appConfig.server.apiPrefix}/roles`, rolesRoutes);
  app.route(`${appConfig.server.apiPrefix}/permissions`, permissionsRoutes);
  app.route(`${appConfig.server.apiPrefix}/admin`, adminRoutes);
  app.route(`${appConfig.server.apiPrefix}/audit-logs`, auditLogsRoutes);

  return app;
}
