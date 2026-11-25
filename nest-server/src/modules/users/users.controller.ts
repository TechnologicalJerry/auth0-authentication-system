import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service.js';
import { RolesService } from '../roles/roles.service.js';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { PermissionsGuard } from '../../common/guards/permissions.guard.js';
import { RequirePermissions } from '../../common/decorators/permissions.decorator.js';
import { CurrentAppUser } from '../../common/decorators/current-app-user.decorator.js';
import { PERMISSIONS } from '../../common/constants/permissions.constants.js';
import {
  updateUserProfileSchema,
  adminUpdateUserSchema,
  updateUserStatusSchema,
  userQuerySchema,
  userIdParamSchema,
} from './users.schema.js';
import {
  assignRoleSchema,
  userRoleParamSchema,
} from '../roles/roles.schema.js';
import { AppError } from '../../common/utils/app-error.util.js';
import { HTTP_STATUS } from '../../common/constants/http-status.constants.js';
import { ErrorCode } from '../../common/enums/error-code.enum.js';
import type { CurrentUserContext } from './users.types.js';

@Controller('users')
@UseGuards(AuthGuard, PermissionsGuard)
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly rolesService: RolesService,
  ) {}

  @Get('me')
  async getMyProfile(@CurrentAppUser() currentUser: CurrentUserContext) {
    return this.usersService.getProfileByAuth0Id(currentUser.auth0UserId);
  }

  @Patch('me')
  async updateMyProfile(
    @CurrentAppUser() currentUser: CurrentUserContext,
    @Body() body: unknown,
  ) {
    const parseResult = updateUserProfileSchema.safeParse(body);
    if (!parseResult.success) {
      throw new AppError(
        'Invalid update data',
        HTTP_STATUS.BAD_REQUEST,
        ErrorCode.VALIDATION_ERROR,
        parseResult.error.issues,
      );
    }
    return this.usersService.updateProfileByAuth0Id(
      currentUser.auth0UserId,
      parseResult.data,
    );
  }

  @Post(':id/roles')
  @RequirePermissions(PERMISSIONS.ROLES_ASSIGN)
  async assignRoleToUser(
    @Param('id') id: string,
    @Body() body: unknown,
    @CurrentAppUser() currentUser: CurrentUserContext,
  ) {
    const paramResult = userIdParamSchema.safeParse({ id });
    if (!paramResult.success) {
      throw new AppError('Invalid user ID', HTTP_STATUS.BAD_REQUEST, ErrorCode.VALIDATION_ERROR);
    }

    const bodyResult = assignRoleSchema.safeParse(body);
    if (!bodyResult.success) {
      throw new AppError(
        'Invalid request payload',
        HTTP_STATUS.BAD_REQUEST,
        ErrorCode.VALIDATION_ERROR,
        bodyResult.error.issues,
      );
    }

    return this.rolesService.assignRoleToUser(
      id,
      bodyResult.data.roleId,
      currentUser.id,
      currentUser.roles,
    );
  }

  @Delete(':id/roles/:roleId')
  @RequirePermissions(PERMISSIONS.ROLES_ASSIGN)
  async revokeRoleFromUser(
    @Param('id') id: string,
    @Param('roleId') roleId: string,
    @CurrentAppUser() currentUser: CurrentUserContext,
  ) {
    const paramResult = userRoleParamSchema.safeParse({ id, roleId });
    if (!paramResult.success || !paramResult.data.roleId) {
      throw new AppError('Invalid user ID or role ID', HTTP_STATUS.BAD_REQUEST, ErrorCode.VALIDATION_ERROR);
    }

    await this.rolesService.revokeRoleFromUser(
      id,
      roleId,
      currentUser.id,
      currentUser.roles,
    );
    return null;
  }

  @Get()
  @RequirePermissions(PERMISSIONS.USERS_READ)
  async getUsers(@Query() query: unknown) {
    const parseResult = userQuerySchema.safeParse(query);
    if (!parseResult.success) {
      throw new AppError(
        'Invalid query parameters',
        HTTP_STATUS.BAD_REQUEST,
        ErrorCode.VALIDATION_ERROR,
        parseResult.error.issues,
      );
    }
    return this.usersService.getUsers(parseResult.data);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.USERS_READ)
  async getUserById(@Param('id') id: string) {
    const paramResult = userIdParamSchema.safeParse({ id });
    if (!paramResult.success) {
      throw new AppError('Invalid user ID', HTTP_STATUS.BAD_REQUEST, ErrorCode.VALIDATION_ERROR);
    }
    return this.usersService.getUserById(id);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.USERS_UPDATE)
  async updateUser(
    @Param('id') id: string,
    @Body() body: unknown,
    @CurrentAppUser() currentUser: CurrentUserContext,
  ) {
    const paramResult = userIdParamSchema.safeParse({ id });
    if (!paramResult.success) {
      throw new AppError('Invalid user ID', HTTP_STATUS.BAD_REQUEST, ErrorCode.VALIDATION_ERROR);
    }

    const bodyResult = adminUpdateUserSchema.safeParse(body);
    if (!bodyResult.success) {
      throw new AppError(
        'Invalid request payload',
        HTTP_STATUS.BAD_REQUEST,
        ErrorCode.VALIDATION_ERROR,
        bodyResult.error.issues,
      );
    }

    return this.usersService.updateUser(id, bodyResult.data, currentUser.id);
  }

  @Patch(':id/status')
  @RequirePermissions(PERMISSIONS.USERS_UPDATE)
  async updateUserStatus(
    @Param('id') id: string,
    @Body() body: unknown,
    @CurrentAppUser() currentUser: CurrentUserContext,
  ) {
    const paramResult = userIdParamSchema.safeParse({ id });
    if (!paramResult.success) {
      throw new AppError('Invalid user ID', HTTP_STATUS.BAD_REQUEST, ErrorCode.VALIDATION_ERROR);
    }

    const bodyResult = updateUserStatusSchema.safeParse(body);
    if (!bodyResult.success) {
      throw new AppError(
        'Invalid status update payload',
        HTTP_STATUS.BAD_REQUEST,
        ErrorCode.VALIDATION_ERROR,
        bodyResult.error.issues,
      );
    }

    return this.usersService.updateUserStatus(id, bodyResult.data, currentUser.id);
  }
}
