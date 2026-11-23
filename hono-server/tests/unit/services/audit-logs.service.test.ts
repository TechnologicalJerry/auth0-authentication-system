import { describe, it, expect, vi, beforeEach } from 'vitest';
import { auditLogsService } from '../../../src/modules/audit-logs/audit-logs.service.js';
import { auditLogsRepository } from '../../../src/modules/audit-logs/audit-logs.repository.js';
import { ErrorCode } from '../../../src/common/enums/error-code.enum.js';

describe('AuditLogsService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('safely handles repository errors without throwing when log() is called', async () => {
    vi.spyOn(auditLogsRepository, 'create').mockRejectedValueOnce(new Error('DB failure'));

    await expect(
      auditLogsService.log({
        action: 'TEST_ACTION',
        resource: 'test',
        status: 'SUCCESS',
      }),
    ).resolves.toBeUndefined();
  });

  it('throws RESOURCE_NOT_FOUND when getAuditLogById cannot find record', async () => {
    vi.spyOn(auditLogsRepository, 'findById').mockResolvedValueOnce(null);

    await expect(auditLogsService.getAuditLogById('nonexistent-uuid')).rejects.toThrowError(
      expect.objectContaining({ code: ErrorCode.RESOURCE_NOT_FOUND }),
    );
  });
});
