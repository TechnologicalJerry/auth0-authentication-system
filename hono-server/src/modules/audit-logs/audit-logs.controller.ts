import type { Context } from 'hono';
import { auditLogsService } from './audit-logs.service.js';
import { auditLogQuerySchema, auditLogIdParamSchema } from './audit-logs.schema.js';
import { sendSuccess } from '../../common/utils/response.util.js';
import { HTTP_STATUS } from '../../common/constants/http-status.constants.js';
import { AppError } from '../../common/utils/app-error.util.js';
import { ErrorCode } from '../../common/enums/error-code.enum.js';
import type { AppVariables } from '../../common/types/index.js';

export class AuditLogsController {
  async getAuditLogs(c: Context<{ Variables: AppVariables }>): Promise<Response> {
    const rawQuery = c.req.query();
    const parseResult = auditLogQuerySchema.safeParse(rawQuery);
    if (!parseResult.success) {
      throw new AppError(
        'Invalid query parameters',
        HTTP_STATUS.BAD_REQUEST,
        ErrorCode.VALIDATION_ERROR,
        parseResult.error.issues,
      );
    }

    const result = await auditLogsService.getAuditLogs(parseResult.data);
    return sendSuccess(c, HTTP_STATUS.OK, 'Audit logs retrieved successfully', result.items, result.pagination);
  }

  async getAuditLogById(c: Context<{ Variables: AppVariables }>): Promise<Response> {
    const rawParams = { id: c.req.param('id') };
    const paramResult = auditLogIdParamSchema.safeParse(rawParams);
    if (!paramResult.success) {
      throw new AppError('Invalid audit log ID', HTTP_STATUS.BAD_REQUEST, ErrorCode.VALIDATION_ERROR);
    }

    const record = await auditLogsService.getAuditLogById(paramResult.data.id);
    return sendSuccess(c, HTTP_STATUS.OK, 'Audit log retrieved successfully', record);
  }
}

export const auditLogsController = new AuditLogsController();
