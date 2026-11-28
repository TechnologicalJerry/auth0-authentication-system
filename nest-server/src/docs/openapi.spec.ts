import { appConfig } from '../config/app.config.js';

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Auth0 Authentication System API — NestJS Server',
    version: appConfig.server.appVersion,
    description:
      'Production-ready, highly observable NestJS backend API featuring Auth0 JWT verification, Role-Based Access Control (RBAC), Redis 8 caching, distributed rate limiting, and structured audit logs.',
    contact: {
      name: 'API Support',
    },
  },
  servers: [
    {
      url: `http://localhost:${appConfig.server.port}${appConfig.server.apiPrefix}`,
      description: 'Local development server',
    },
    {
      url: appConfig.server.apiPrefix,
      description: 'Current API base path',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Auth0-issued RS256 JWT access token',
      },
    },
    schemas: {
      ApiSuccessResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Operation completed successfully' },
          data: { type: 'object' },
          timestamp: { type: 'string', format: 'date-time' },
        },
      },
      ApiErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string', example: 'An error occurred' },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'INTERNAL_SERVER_ERROR' },
              details: { type: 'object' },
            },
          },
          timestamp: { type: 'string', format: 'date-time' },
        },
      },
      AuditLog: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          actorUserId: { type: 'string', format: 'uuid', nullable: true },
          action: { type: 'string' },
          resource: { type: 'string' },
          resourceId: { type: 'string', nullable: true },
          status: { type: 'string', enum: ['SUCCESS', 'FAILURE'] },
          ipAddress: { type: 'string', nullable: true },
          userAgent: { type: 'string', nullable: true },
          correlationId: { type: 'string', nullable: true },
          metadata: { type: 'object', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
    },
  },
  tags: [
    { name: 'Health', description: 'System health, liveness, and readiness probes' },
    { name: 'Auth', description: 'Authentication and verified identity inspection' },
    { name: 'Users', description: 'User profile and administrative user management' },
    { name: 'Roles', description: 'Role definitions and user-role assignment' },
    { name: 'Permissions', description: 'Permission catalog and role mapping' },
    { name: 'Admin', description: 'Administrative analytics and system metrics' },
    { name: 'Audit Logs', description: 'Append-only audit trail exploration' },
  ],
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Application health status',
        responses: { 200: { description: 'Application is operational' } },
      },
    },
    '/health/live': {
      get: {
        tags: ['Health'],
        summary: 'Liveness probe',
        responses: { 200: { description: 'Process is alive' } },
      },
    },
    '/health/ready': {
      get: {
        tags: ['Health'],
        summary: 'Readiness probe',
        responses: {
          200: { description: 'Database and Redis are ready' },
          503: { description: 'Dependencies are unavailable' },
        },
      },
    },
    '/health/dependencies': {
      get: {
        tags: ['Health'],
        summary: 'Dependencies ping and latency inspection',
        responses: { 200: { description: 'Dependencies status' } },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Retrieve authenticated caller profile',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'User profile and resolved authorization context' },
          401: { description: 'Authentication required' },
        },
      },
    },
    '/auth/status': {
      get: {
        tags: ['Auth'],
        summary: 'Inspect token state',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Token status and claims' } },
      },
    },
    '/audit-logs': {
      get: {
        tags: ['Audit Logs'],
        summary: 'List paginated audit records',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
          { name: 'action', in: 'query', schema: { type: 'string' } },
          { name: 'resource', in: 'query', schema: { type: 'string' } },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['SUCCESS', 'FAILURE'] } },
        ],
        responses: {
          200: { description: 'Audit log entries' },
          403: { description: 'Forbidden - Insufficient permissions' },
        },
      },
    },
    '/audit-logs/{id}': {
      get: {
        tags: ['Audit Logs'],
        summary: 'Get single audit record by ID',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: {
          200: { description: 'Audit log record details' },
          404: { description: 'Audit log record not found' },
        },
      },
    },
  },
};
