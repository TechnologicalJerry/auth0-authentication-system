import { Hono } from 'hono';
import { adminController } from './admin.controller.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorizeRole } from '../../middlewares/authorize-role.middleware.js';
import { SYSTEM_ROLES } from '../../common/constants/roles.constants.js';

export const adminRoutes = new Hono();

adminRoutes.get(
  '/dashboard',
  authenticate,
  authorizeRole(SYSTEM_ROLES.SUPER_ADMIN, SYSTEM_ROLES.ADMIN),
  (c) => adminController.getDashboard(c),
);

adminRoutes.get(
  '/users/statistics',
  authenticate,
  authorizeRole(SYSTEM_ROLES.SUPER_ADMIN, SYSTEM_ROLES.ADMIN),
  (c) => adminController.getUserStatistics(c),
);

adminRoutes.get(
  '/roles/statistics',
  authenticate,
  authorizeRole(SYSTEM_ROLES.SUPER_ADMIN, SYSTEM_ROLES.ADMIN),
  (c) => adminController.getRoleStatistics(c),
);
