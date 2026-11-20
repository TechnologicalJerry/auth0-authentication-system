import type { Context } from 'hono';
import { usersService } from './users.service.js';
import {
  updateUserProfileSchema,
  adminUpdateUserSchema,
  updateUserStatusSchema,
  userQuerySchema,
  userIdParamSchema,
} from './users.schema.js';
import { formatSuccessResponse } from '../../common/utils/response.util.js';
import { HTTP_STATUS } from '../../common/constants/http-status.constants.js';
import { AppError } from '../../common/utils/app-error.util.js';
import { ErrorCode } from '../../common/enums/error-code.enum.js';
import type { CurrentUserContext } from './users.types.js';

export class UsersController {
  async getMe(c: Context) {
    const currentUser = c.get('currentUser') as CurrentUserContext | undefined;
    if (!currentUser) {
      throw new AppError(
        'Authentication required',
        HTTP_STATUS.UNAUTHORIZED,
        ErrorCode.AUTHENTICATION_REQUIRED,
      );
    }

    const profile = await usersService.getProfileByAuth0Id(currentUser.auth0UserId);
    return c.json(
      formatSuccessResponse(profile, 'Profile retrieved successfully', HTTP_STATUS.OK),
      HTTP_STATUS.OK,
    );
  }

  async updateMe(c: Context) {
    const currentUser = c.get('currentUser') as CurrentUserContext | undefined;
    if (!currentUser) {
      throw new AppError(
        'Authentication required',
        HTTP_STATUS.UNAUTHORIZED,
        ErrorCode.AUTHENTICATION_REQUIRED,
      );
    }

    const body = await c.req.json().catch(() => ({}));
    const parseResult = updateUserProfileSchema.safeParse(body);
    if (!parseResult.success) {
      throw new AppError(
        'Invalid request payload',
        HTTP_STATUS.BAD_REQUEST,
        ErrorCode.VALIDATION_ERROR,
        parseResult.error.issues,
      );
    }

    const updated = await usersService.updateProfileByAuth0Id(
      currentUser.auth0UserId,
      parseResult.data,
    );
    return c.json(
      formatSuccessResponse(updated, 'Profile updated successfully', HTTP_STATUS.OK),
      HTTP_STATUS.OK,
    );
  }

  async getUsers(c: Context) {
    const query = c.req.query();
    const parseResult = userQuerySchema.safeParse(query);
    if (!parseResult.success) {
      throw new AppError(
        'Invalid query parameters',
        HTTP_STATUS.BAD_REQUEST,
        ErrorCode.VALIDATION_ERROR,
        parseResult.error.issues,
      );
    }

    const result = await usersService.getUsers(parseResult.data);
    return c.json(
      formatSuccessResponse(result.data, 'Users retrieved successfully', HTTP_STATUS.OK, result.pagination),
      HTTP_STATUS.OK,
    );
  }

  async getUserById(c: Context) {
    const id = c.req.param('id');
    const paramResult = userIdParamSchema.safeParse({ id });
    if (!paramResult.success) {
      throw new AppError(
        'Invalid user ID format',
        HTTP_STATUS.BAD_REQUEST,
        ErrorCode.VALIDATION_ERROR,
        paramResult.error.issues,
      );
    }

    const user = await usersService.getUserById(id);
    return c.json(
      formatSuccessResponse(user, 'User retrieved successfully', HTTP_STATUS.OK),
      HTTP_STATUS.OK,
    );
  }

  async updateUser(c: Context) {
    const id = c.req.param('id');
    const paramResult = userIdParamSchema.safeParse({ id });
    if (!paramResult.success) {
      throw new AppError(
        'Invalid user ID format',
        HTTP_STATUS.BAD_REQUEST,
        ErrorCode.VALIDATION_ERROR,
        paramResult.error.issues,
      );
    }

    const body = await c.req.json().catch(() => ({}));
    const parseResult = adminUpdateUserSchema.safeParse(body);
    if (!parseResult.success) {
      throw new AppError(
        'Invalid request payload',
        HTTP_STATUS.BAD_REQUEST,
        ErrorCode.VALIDATION_ERROR,
        parseResult.error.issues,
      );
    }

    const updated = await usersService.updateUser(id, parseResult.data);
    return c.json(
      formatSuccessResponse(updated, 'User updated successfully', HTTP_STATUS.OK),
      HTTP_STATUS.OK,
    );
  }

  async updateUserStatus(c: Context) {
    const id = c.req.param('id');
    const paramResult = userIdParamSchema.safeParse({ id });
    if (!paramResult.success) {
      throw new AppError(
        'Invalid user ID format',
        HTTP_STATUS.BAD_REQUEST,
        ErrorCode.VALIDATION_ERROR,
        paramResult.error.issues,
      );
    }

    const body = await c.req.json().catch(() => ({}));
    const parseResult = updateUserStatusSchema.safeParse(body);
    if (!parseResult.success) {
      throw new AppError(
        'Invalid status update payload',
        HTTP_STATUS.BAD_REQUEST,
        ErrorCode.VALIDATION_ERROR,
        parseResult.error.issues,
      );
    }

    const currentUser = c.get('currentUser') as CurrentUserContext | undefined;
    const updated = await usersService.updateUserStatus(id, parseResult.data, currentUser?.id);
    return c.json(
      formatSuccessResponse(updated, 'User status updated successfully', HTTP_STATUS.OK),
      HTTP_STATUS.OK,
    );
  }
}

export const usersController = new UsersController();
