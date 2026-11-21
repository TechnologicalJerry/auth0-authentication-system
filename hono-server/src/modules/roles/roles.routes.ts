import { Hono } from 'hono';
import { rolesController } from './roles.controller.js';
import { permissionsController } from '../permissions/permissions.controller.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorizePermission } from '../../middlewares/authorize-permission.middleware.js';
import { PERMISSIONS } from '../../common/constants/permissions.constants.js';

export const rolesRoutes = new Hono();

// Role CRUD
rolesRoutes.get(
  '/',
  authenticate,
  authorizePermission(PERMISSIONS.ROLES_READ),
  (c) => rolesController.getRoles(c),
);
rolesRoutes.get(
  '/:id',
  authenticate,
  authorizePermission(PERMISSIONS.ROLES_READ),
  (c) => rolesController.getRoleById(c),
);
rolesRoutes.post(
  '/',
  authenticate,
  authorizePermission(PERMISSIONS.ROLES_CREATE),
  (c) => rolesController.createRole(c),
);
rolesRoutes.patch(
  '/:id',
  authenticate,
  authorizePermission(PERMISSIONS.ROLES_UPDATE),
  (c) => rolesController.updateRole(c),
);
rolesRoutes.delete(
  '/:id',
  authenticate,
  authorizePermission(PERMISSIONS.ROLES_DELETE),
  (c) => rolesController.deleteRole(c),
);

// Role Permissions
rolesRoutes.get(
  '/:id/permissions',
  authenticate,
  authorizePermission(PERMISSIONS.PERMISSIONS_READ),
  (c) => permissionsController.getRolePermissions(c),
);
rolesRoutes.put(
  '/:id/permissions',
  authenticate,
  authorizePermission(PERMISSIONS.PERMISSIONS_MANAGE),
  (c) => permissionsController.updateRolePermissions(c),
);
