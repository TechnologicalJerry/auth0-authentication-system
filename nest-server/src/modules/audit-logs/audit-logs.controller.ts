import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuditLogsService } from './audit-logs.service.js';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { PermissionsGuard } from '../../common/guards/permissions.guard.js';
import { RequirePermissions } from '../../common/decorators/permissions.decorator.js';
import { PERMISSIONS } from '../../common/constants/permissions.constants.js';
import {
  auditLogQuerySchema,
  auditLogIdParamSchema,
} from './audit-logs.schema.js';
import { AppError } from '../../common/utils/app-error.util.js';
import { HTTP_STATUS } from '../../common/constants/http-status.constants.js';
import { ErrorCode } from '../../common/enums/error-code.enum.js';

@Controller('audit-logs')
@UseGuards(AuthGuard, PermissionsGuard)
export class AuditLogsController {
  constructor(private readonly auditLogsService: AuditLogsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.AUDIT_LOGS_READ)
  async getAuditLogs(@Query() query: unknown) {
    const parseResult = auditLogQuerySchema.safeParse(query);
    if (!parseResult.success) {
      throw new AppError(
        'Invalid query parameters',
        HTTP_STATUS.BAD_REQUEST,
        ErrorCode.VALIDATION_ERROR,
        parseResult.error.issues,
      );
    }
    return this.auditLogsService.getAuditLogs(parseResult.data);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.AUDIT_LOGS_READ)
  async getAuditLogById(@Param('id') id: string) {
    const paramResult = auditLogIdParamSchema.safeParse({ id });
    if (!paramResult.success) {
      throw new AppError('Invalid audit log ID', HTTP_STATUS.BAD_REQUEST, ErrorCode.VALIDATION_ERROR);
    }
    return this.auditLogsService.getAuditLogById(id);
  }
}
