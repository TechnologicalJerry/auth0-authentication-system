import { Hono } from 'hono';
import { auditLogsController } from './audit-logs.controller.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorizePermission } from '../../middlewares/authorize-permission.middleware.js';
import { adminRateLimiter } from '../../middlewares/rate-limit.middleware.js';
import { PERMISSIONS } from '../../common/constants/permissions.constants.js';
import type { AppVariables } from '../../common/types/index.js';

export const auditLogsRoutes = new Hono<{ Variables: AppVariables }>();

auditLogsRoutes.use('*', adminRateLimiter);
auditLogsRoutes.use('*', authenticate);
auditLogsRoutes.use('*', authorizePermission(PERMISSIONS.AUDIT_LOGS_READ));

auditLogsRoutes.get('/', (c) => auditLogsController.getAuditLogs(c));
auditLogsRoutes.get('/:id', (c) => auditLogsController.getAuditLogById(c));
