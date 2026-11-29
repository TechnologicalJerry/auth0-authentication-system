import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';
import { createTestApp } from '../helpers/test-app.js';
import { Auth0Service } from '../../src/integrations/auth0/auth0.service.js';
import { UsersService } from '../../src/modules/users/users.service.js';
import { AuditLogsService } from '../../src/modules/audit-logs/audit-logs.service.js';
import {
  MOCK_ADMIN_USER,
  MOCK_ADMIN_CONTEXT,
  createMockBearerHeader,
} from '../helpers/mock-auth0.js';

vi.mock('../../src/infrastructure/redis/redis.service.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/infrastructure/redis/redis.service.js')>();
  return {
    ...actual,
    redisService: {
      consumeRateLimit: vi.fn().mockResolvedValue({
        allowed: true,
        limit: 100,
        remaining: 99,
        resetTimeMs: Date.now() + 60000,
        retryAfterSeconds: 0,
      }),
    },
  };
});

describe('Audit Logs Integration Tests', () => {
  let app: INestApplication;
  const mockAuth0Service = { verifyToken: vi.fn() };
  const mockUsersService = { syncAuth0User: vi.fn() };
  const mockAuditLogsService = {
    getAuditLogs: vi.fn(),
    getAuditLogById: vi.fn(),
  };

  beforeAll(async () => {
    app = await createTestApp({
      customizeBuilder: (builder) =>
        builder
          .overrideProvider(Auth0Service)
          .useValue(mockAuth0Service)
          .overrideProvider(UsersService)
          .useValue(mockUsersService)
          .overrideProvider(AuditLogsService)
          .useValue(mockAuditLogsService),
    });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/v1/audit-logs returns paginated audit log entries for ADMIN', async () => {
    mockAuth0Service.verifyToken.mockResolvedValueOnce({ user: MOCK_ADMIN_USER });
    mockUsersService.syncAuth0User.mockResolvedValueOnce(MOCK_ADMIN_CONTEXT);
    mockAuditLogsService.getAuditLogs.mockResolvedValueOnce({
      items: [
        {
          id: '77777777-7777-4777-8777-777777777777',
          action: 'ROLE_CREATED',
          resource: 'role',
          status: 'SUCCESS',
        },
      ],
      pagination: { total: 1, page: 1, limit: 20, totalPages: 1 },
    });

    const res = await request(app.getHttpServer())
      .get('/api/v1/audit-logs?action=ROLE_CREATED')
      .set(createMockBearerHeader('admin-token'))
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.items).toHaveLength(1);
    expect(res.body.data.items[0].action).toBe('ROLE_CREATED');
  });

  it('GET /api/v1/audit-logs/:id validates UUID param and returns audit record', async () => {
    const id = '77777777-7777-4777-8777-777777777777';
    mockAuth0Service.verifyToken.mockResolvedValueOnce({ user: MOCK_ADMIN_USER });
    mockUsersService.syncAuth0User.mockResolvedValueOnce(MOCK_ADMIN_CONTEXT);
    mockAuditLogsService.getAuditLogById.mockResolvedValueOnce({
      id,
      action: 'ROLE_CREATED',
      resource: 'role',
      status: 'SUCCESS',
    });

    const res = await request(app.getHttpServer())
      .get(`/api/v1/audit-logs/${id}`)
      .set(createMockBearerHeader('admin-token'))
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBe(id);
  });
});
