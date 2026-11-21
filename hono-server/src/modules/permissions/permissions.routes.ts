import { Hono } from 'hono';
import { permissionsController } from './permissions.controller.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorizePermission } from '../../middlewares/authorize-permission.middleware.js';
import { PERMISSIONS } from '../../common/constants/permissions.constants.js';

export const permissionsRoutes = new Hono();

permissionsRoutes.get(
  '/',
  authenticate,
  authorizePermission(PERMISSIONS.PERMISSIONS_READ),
  (c) => permissionsController.getPermissions(c),
);
