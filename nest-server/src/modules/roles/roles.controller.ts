import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Put,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { RolesService } from './roles.service.js';
import { PermissionsService } from '../permissions/permissions.service.js';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { PermissionsGuard } from '../../common/guards/permissions.guard.js';
import { RequirePermissions } from '../../common/decorators/permissions.decorator.js';
import { CurrentAppUser } from '../../common/decorators/current-app-user.decorator.js';
import { PERMISSIONS } from '../../common/constants/permissions.constants.js';
import {
  createRoleSchema,
  updateRoleSchema,
  roleIdParamSchema,
} from './roles.schema.js';
import { updateRolePermissionsSchema } from '../permissions/permissions.schema.js';
import { AppError } from '../../common/utils/app-error.util.js';
import { HTTP_STATUS } from '../../common/constants/http-status.constants.js';
import { ErrorCode } from '../../common/enums/error-code.enum.js';
import type { CurrentUserContext } from '../users/users.types.js';

@Controller('roles')
@UseGuards(AuthGuard, PermissionsGuard)
export class RolesController {
  constructor(
    private readonly rolesService: RolesService,
    private readonly permissionsService: PermissionsService,
  ) {}

  @Get()
  @RequirePermissions(PERMISSIONS.ROLES_READ)
  async getRoles() {
    return this.rolesService.getRoles();
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.ROLES_READ)
  async getRoleById(@Param('id') id: string) {
    const paramResult = roleIdParamSchema.safeParse({ id });
    if (!paramResult.success) {
      throw new AppError('Invalid role ID', HTTP_STATUS.BAD_REQUEST, ErrorCode.VALIDATION_ERROR);
    }
    return this.rolesService.getRoleById(id);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.ROLES_CREATE)
  async createRole(
    @Body() body: unknown,
    @CurrentAppUser() currentUser: CurrentUserContext,
  ) {
    const bodyResult = createRoleSchema.safeParse(body);
    if (!bodyResult.success) {
      throw new AppError(
        'Invalid request payload',
        HTTP_STATUS.BAD_REQUEST,
        ErrorCode.VALIDATION_ERROR,
        bodyResult.error.issues,
      );
    }
    return this.rolesService.createRole(bodyResult.data, currentUser.id);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.ROLES_UPDATE)
  async updateRole(
    @Param('id') id: string,
    @Body() body: unknown,
    @CurrentAppUser() currentUser: CurrentUserContext,
  ) {
    const paramResult = roleIdParamSchema.safeParse({ id });
    if (!paramResult.success) {
      throw new AppError('Invalid role ID', HTTP_STATUS.BAD_REQUEST, ErrorCode.VALIDATION_ERROR);
    }

    const bodyResult = updateRoleSchema.safeParse(body);
    if (!bodyResult.success) {
      throw new AppError(
        'Invalid request payload',
        HTTP_STATUS.BAD_REQUEST,
        ErrorCode.VALIDATION_ERROR,
        bodyResult.error.issues,
      );
    }

    return this.rolesService.updateRole(id, bodyResult.data, currentUser.id);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.ROLES_DELETE)
  async deleteRole(
    @Param('id') id: string,
    @CurrentAppUser() currentUser: CurrentUserContext,
  ) {
    const paramResult = roleIdParamSchema.safeParse({ id });
    if (!paramResult.success) {
      throw new AppError('Invalid role ID', HTTP_STATUS.BAD_REQUEST, ErrorCode.VALIDATION_ERROR);
    }

    await this.rolesService.deleteRole(id, currentUser.id);
    return null;
  }

  @Get(':id/permissions')
  @RequirePermissions(PERMISSIONS.PERMISSIONS_READ)
  async getRolePermissions(@Param('id') id: string) {
    const paramResult = roleIdParamSchema.safeParse({ id });
    if (!paramResult.success) {
      throw new AppError('Invalid role ID', HTTP_STATUS.BAD_REQUEST, ErrorCode.VALIDATION_ERROR);
    }
    return this.permissionsService.getRolePermissions(id);
  }

  @Put(':id/permissions')
  @RequirePermissions(PERMISSIONS.PERMISSIONS_MANAGE)
  async updateRolePermissions(
    @Param('id') id: string,
    @Body() body: unknown,
    @CurrentAppUser() currentUser: CurrentUserContext,
  ) {
    const paramResult = roleIdParamSchema.safeParse({ id });
    if (!paramResult.success) {
      throw new AppError('Invalid role ID', HTTP_STATUS.BAD_REQUEST, ErrorCode.VALIDATION_ERROR);
    }

    const bodyResult = updateRolePermissionsSchema.safeParse(body);
    if (!bodyResult.success) {
      throw new AppError(
        'Invalid request payload',
        HTTP_STATUS.BAD_REQUEST,
        ErrorCode.VALIDATION_ERROR,
        bodyResult.error.issues,
      );
    }

    return this.permissionsService.updateRolePermissions(
      id,
      bodyResult.data.permissionIds,
      currentUser.id,
    );
  }
}
