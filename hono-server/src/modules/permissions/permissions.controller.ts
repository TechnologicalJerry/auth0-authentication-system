import type { Context } from 'hono';
import { permissionsService } from './permissions.service.js';
import { updateRolePermissionsSchema, roleIdParamSchema } from './permissions.schema.js';
import { formatSuccessResponse } from '../../common/utils/response.util.js';
import { HTTP_STATUS } from '../../common/constants/http-status.constants.js';
import { AppError } from '../../common/utils/app-error.util.js';
import { ErrorCode } from '../../common/enums/error-code.enum.js';
import type { CurrentUserContext } from '../users/users.types.js';

export class PermissionsController {
  async getPermissions(c: Context) {
    const permissions = await permissionsService.getPermissions();
    return c.json(
      formatSuccessResponse(permissions, 'Permissions retrieved successfully', HTTP_STATUS.OK),
      HTTP_STATUS.OK,
    );
  }

  async getRolePermissions(c: Context) {
    const id = c.req.param('id');
    const paramResult = roleIdParamSchema.safeParse({ id });
    if (!paramResult.success) {
      throw new AppError('Invalid role ID', HTTP_STATUS.BAD_REQUEST, ErrorCode.VALIDATION_ERROR);
    }

    const rolePermissions = await permissionsService.getRolePermissions(id);
    return c.json(
      formatSuccessResponse(rolePermissions, 'Role permissions retrieved successfully', HTTP_STATUS.OK),
      HTTP_STATUS.OK,
    );
  }

  async updateRolePermissions(c: Context) {
    const id = c.req.param('id');
    const paramResult = roleIdParamSchema.safeParse({ id });
    if (!paramResult.success) {
      throw new AppError('Invalid role ID', HTTP_STATUS.BAD_REQUEST, ErrorCode.VALIDATION_ERROR);
    }

    const body = await c.req.json().catch(() => ({}));
    const bodyResult = updateRolePermissionsSchema.safeParse(body);
    if (!bodyResult.success) {
      throw new AppError(
        'Invalid request payload',
        HTTP_STATUS.BAD_REQUEST,
        ErrorCode.VALIDATION_ERROR,
        bodyResult.error.issues,
      );
    }

    const currentUser = c.get('currentUser') as CurrentUserContext | undefined;
    const updated = await permissionsService.updateRolePermissions(
      id,
      bodyResult.data.permissionIds,
      currentUser?.id,
    );

    return c.json(
      formatSuccessResponse(updated, 'Role permissions updated successfully', HTTP_STATUS.OK),
      HTTP_STATUS.OK,
    );
  }
}

export const permissionsController = new PermissionsController();
