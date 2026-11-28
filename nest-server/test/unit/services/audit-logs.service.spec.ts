import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuditLogsService } from '../../../src/modules/audit-logs/audit-logs.service.js';
import type { AuditLogsRepository } from '../../../src/modules/audit-logs/audit-logs.repository.js';
import { ErrorCode } from '../../../src/common/enums/error-code.enum.js';

describe('AuditLogsService', () => {
  let auditLogsService: AuditLogsService;
  let mockRepo: {
    create: ReturnType<typeof vi.fn>;
    findMany: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mockRepo = {
      create: vi.fn(),
      findMany: vi.fn(),
      findById: vi.fn(),
    };

    auditLogsService = new AuditLogsService(mockRepo as unknown as AuditLogsRepository);
  });

  it('absorbs persistence failures gracefully without throwing during log()', async () => {
    mockRepo.create.mockRejectedValueOnce(new Error('DB write failure'));

    await expect(
      auditLogsService.log({
        action: 'USER_UPDATED',
        resource: 'user',
        status: 'SUCCESS',
      }),
    ).resolves.toBeUndefined();
  });

  it('throws RESOURCE_NOT_FOUND when audit log entry does not exist', async () => {
    mockRepo.findById.mockResolvedValueOnce(null);

    await expect(auditLogsService.getAuditLogById('missing-id')).rejects.toMatchObject({
      code: ErrorCode.RESOURCE_NOT_FOUND,
      statusCode: 404,
    });
  });
});
