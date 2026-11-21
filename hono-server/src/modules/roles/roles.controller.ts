import type { Context } from 'hono';
import { rolesService } from './roles.service.js';
import {
  createRoleSchema,
  updateRoleSchema,
  roleIdParamSchema,
  assignRoleSchema,
  userRoleParamSchema,
} from './roles.schema.js';
import { formatSuccessResponse } from '../../common/utils/response.util.js';
import { HTTP_STATUS } from '../../common/constants/http-status.constants.js';
import { AppError } from '../../common/utils/app-error.util.js';
import { ErrorCode } from '../../common/enums/error-code.enum.js';
import type { CurrentUserContext } from '../users/users.types.js';

export class RolesController {
  async getRoles(c: Context) {
    const roles = await rolesService.getRoles();
    return c.json(
      formatSuccessResponse(roles, 'Roles retrieved successfully', HTTP_STATUS.OK),
      HTTP_STATUS.OK,
    );
  }

  async getRoleById(c: Context) {
    const id = c.req.param('id');
    const paramResult = roleIdParamSchema.safeParse({ id });
    if (!paramResult.success) {
      throw new AppError('Invalid role ID', HTTP_STATUS.BAD_REQUEST, ErrorCode.VALIDATION_ERROR);
    }

    const role = await rolesService.getRoleById(id);
    return c.json(
      formatSuccessResponse(role, 'Role retrieved successfully', HTTP_STATUS.OK),
      HTTP_STATUS.OK,
    );
  }

  async createRole(c: Context) {
    const body = await c.req.json().catch(() => ({}));
    const bodyResult = createRoleSchema.safeParse(body);
    if (!bodyResult.success) {
      throw new AppError(
        'Invalid request payload',
        HTTP_STATUS.BAD_REQUEST,
        ErrorCode.VALIDATION_ERROR,
        bodyResult.error.issues,
      );
    }

    const currentUser = c.get('currentUser') as CurrentUserContext | undefined;
    const created = await rolesService.createRole(bodyResult.data, currentUser?.id);
    return c.json(
      formatSuccessResponse(created, 'Role created successfully', HTTP_STATUS.CREATED),
      HTTP_STATUS.CREATED,
    );
  }

  async updateRole(c: Context) {
    const id = c.req.param('id');
    const paramResult = roleIdParamSchema.safeParse({ id });
    if (!paramResult.success) {
      throw new AppError('Invalid role ID', HTTP_STATUS.BAD_REQUEST, ErrorCode.VALIDATION_ERROR);
    }

    const body = await c.req.json().catch(() => ({}));
    const bodyResult = updateRoleSchema.safeParse(body);
    if (!bodyResult.success) {
      throw new AppError(
        'Invalid request payload',
        HTTP_STATUS.BAD_REQUEST,
        ErrorCode.VALIDATION_ERROR,
        bodyResult.error.issues,
      );
    }

    const currentUser = c.get('currentUser') as CurrentUserContext | undefined;
    const updated = await rolesService.updateRole(id, bodyResult.data, currentUser?.id);
    return c.json(
      formatSuccessResponse(updated, 'Role updated successfully', HTTP_STATUS.OK),
      HTTP_STATUS.OK,
    );
  }

  async deleteRole(c: Context) {
    const id = c.req.param('id');
    const paramResult = roleIdParamSchema.safeParse({ id });
    if (!paramResult.success) {
      throw new AppError('Invalid role ID', HTTP_STATUS.BAD_REQUEST, ErrorCode.VALIDATION_ERROR);
    }

    const currentUser = c.get('currentUser') as CurrentUserContext | undefined;
    await rolesService.deleteRole(id, currentUser?.id);
    return c.json(
      formatSuccessResponse(null, 'Role deleted successfully', HTTP_STATUS.OK),
      HTTP_STATUS.OK,
    );
  }

  async assignRoleToUser(c: Context) {
    const id = c.req.param('id');
    const paramResult = userRoleParamSchema.safeParse({ id });
    if (!paramResult.success) {
      throw new AppError('Invalid user ID', HTTP_STATUS.BAD_REQUEST, ErrorCode.VALIDATION_ERROR);
    }

    const body = await c.req.json().catch(() => ({}));
    const bodyResult = assignRoleSchema.safeParse(body);
    if (!bodyResult.success) {
      throw new AppError(
        'Invalid role assignment payload',
        HTTP_STATUS.BAD_REQUEST,
        ErrorCode.VALIDATION_ERROR,
        bodyResult.error.issues,
      );
    }

    const currentUser = c.get('currentUser') as CurrentUserContext | undefined;
    const assignment = await rolesService.assignRoleToUser(
      id,
      bodyResult.data.roleId,
      currentUser?.id,
      currentUser?.roles ?? [],
    );

    return c.json(
      formatSuccessResponse(assignment, 'Role assigned successfully', HTTP_STATUS.OK),
      HTTP_STATUS.OK,
    );
  }

  async revokeRoleFromUser(c: Context) {
    const id = c.req.param('id');
    const roleId = c.req.param('roleId');
    const paramResult = userRoleParamSchema.safeParse({ id, roleId });
    if (!paramResult.success || !roleId) {
      throw new AppError('Invalid parameters', HTTP_STATUS.BAD_REQUEST, ErrorCode.VALIDATION_ERROR);
    }

    const currentUser = c.get('currentUser') as CurrentUserContext | undefined;
    await rolesService.revokeRoleFromUser(id, roleId, currentUser?.id, currentUser?.roles ?? []);

    return c.json(
      formatSuccessResponse(null, 'Role revoked successfully', HTTP_STATUS.OK),
      HTTP_STATUS.OK,
    );
  }
}

export const rolesController = new RolesController();
