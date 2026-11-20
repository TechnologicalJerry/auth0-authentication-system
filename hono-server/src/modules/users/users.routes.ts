import { Hono } from 'hono';
import { usersController } from './users.controller.js';
import { rolesController } from '../roles/roles.controller.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { authorizePermission } from '../../middlewares/authorize-permission.middleware.js';
import { PERMISSIONS } from '../../common/constants/permissions.constants.js';

export const usersRoutes = new Hono();

// Current authenticated user profile endpoints
usersRoutes.get('/me', authenticate, (c) => usersController.getMe(c));
usersRoutes.patch('/me', authenticate, (c) => usersController.updateMe(c));

// User-Role assignment endpoints
usersRoutes.post(
  '/:id/roles',
  authenticate,
  authorizePermission(PERMISSIONS.ROLES_ASSIGN),
  (c) => rolesController.assignRoleToUser(c),
);
usersRoutes.delete(
  '/:id/roles/:roleId',
  authenticate,
  authorizePermission(PERMISSIONS.ROLES_ASSIGN),
  (c) => rolesController.revokeRoleFromUser(c),
);

// Administrative user management endpoints
usersRoutes.get(
  '/',
  authenticate,
  authorizePermission(PERMISSIONS.USERS_READ),
  (c) => usersController.getUsers(c),
);
usersRoutes.get(
  '/:id',
  authenticate,
  authorizePermission(PERMISSIONS.USERS_READ),
  (c) => usersController.getUserById(c),
);
usersRoutes.patch(
  '/:id',
  authenticate,
  authorizePermission(PERMISSIONS.USERS_UPDATE),
  (c) => usersController.updateUser(c),
);
usersRoutes.patch(
  '/:id/status',
  authenticate,
  authorizePermission(PERMISSIONS.USERS_UPDATE),
  (c) => usersController.updateUserStatus(c),
);
