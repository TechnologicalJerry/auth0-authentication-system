import { Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '../../integrations/auth0/auth0.types.js';
import { UsersRepository } from './users.repository.js';
import { AuthCacheService } from '../../infrastructure/cache/auth-cache.service.js';
import { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import { prisma } from '../../database/prisma.client.js';
import { SYSTEM_ROLES } from '../../common/constants/roles.constants.js';
import { AppError } from '../../common/utils/app-error.util.js';
import { HTTP_STATUS } from '../../common/constants/http-status.constants.js';
import { ErrorCode } from '../../common/enums/error-code.enum.js';
import { logger } from '../../services/logger.service.js';
import type {
  CurrentUserContext,
  UserResponseDto,
  UpdateUserProfileDto,
  AdminUpdateUserDto,
  UpdateUserStatusDto,
  UserQueryFilter,
  PaginatedResult,
  ApplicationUserRecord,
} from './users.types.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly authCacheService: AuthCacheService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  /**
   * Synchronizes authenticated Auth0 user profile into local PostgreSQL database (JIT provisioning).
   * Validates account activity state and returns the cached/resolved authorization context.
   */
  async syncAuth0User(auth0User: AuthenticatedUser): Promise<CurrentUserContext> {
    const claims = auth0User.claims;
    const email = (claims['email'] as string) || `${auth0User.sub}@placeholder.auth0.com`;
    const emailVerified = Boolean(claims['email_verified']);
    const firstName =
      (claims['given_name'] as string) ||
      (claims['name'] as string)?.split(' ')[0] ||
      null;
    const lastName = (claims['family_name'] as string) || null;
    const displayName =
      (claims['nickname'] as string) || (claims['name'] as string) || null;
    const profilePicture = (claims['picture'] as string) || null;

    let user = await this.usersRepository.findByAuth0UserId(auth0User.sub);

    if (!user) {
      logger.info(
        { auth0UserId: auth0User.sub, email },
        'Provisioning new application user from Auth0 identity',
      );

      user = await this.usersRepository.upsertFromAuth0({
        auth0UserId: auth0User.sub,
        email,
        emailVerified,
        firstName: firstName ?? undefined,
        lastName: lastName ?? undefined,
        displayName: displayName ?? undefined,
        profilePicture: profilePicture ?? undefined,
      });

      // Assign default USER role to new account if role exists
      const defaultRole = await prisma.role.findUnique({
        where: { name: SYSTEM_ROLES.USER },
      });

      if (defaultRole) {
        await prisma.userRole
          .create({
            data: {
              userId: user.id,
              roleId: defaultRole.id,
            },
          })
          .catch((err) => {
            logger.warn({ err }, 'Failed to assign default USER role on registration');
          });
      }

      await this.auditLogsService.log({
        actorUserId: user.id,
        action: 'USER_REGISTERED',
        resource: 'user',
        resourceId: user.id,
        status: 'SUCCESS',
        metadata: { auth0UserId: auth0User.sub, email },
      });
    } else {
      // Update last login timestamp asynchronously
      void this.usersRepository.updateLastLogin(auth0User.sub);
    }

    // Retrieve user context with Redis caching
    const context = await this.authCacheService.getUserContext(auth0User.sub);

    if (!context) {
      throw new AppError(
        'Failed to resolve application user context',
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
        ErrorCode.INTERNAL_SERVER_ERROR,
      );
    }

    // Check account status gates
    if (!context.isActive) {
      throw new AppError(
        'Your account has been deactivated. Please contact support.',
        HTTP_STATUS.FORBIDDEN,
        ErrorCode.USER_INACTIVE,
      );
    }

    if (context.isBlocked) {
      throw new AppError(
        'Your account has been suspended.',
        HTTP_STATUS.FORBIDDEN,
        ErrorCode.USER_BLOCKED,
      );
    }

    return context;
  }

  async getProfileByAuth0Id(auth0UserId: string): Promise<UserResponseDto> {
    const user = await this.usersRepository.findByAuth0UserId(auth0UserId);
    if (!user) {
      throw new AppError('User not found', HTTP_STATUS.NOT_FOUND, ErrorCode.USER_NOT_FOUND);
    }

    const context = await this.authCacheService.getUserContext(auth0UserId);
    return this.mapToDto(user, context?.roles, context?.permissions);
  }

  async updateProfileByAuth0Id(
    auth0UserId: string,
    dto: UpdateUserProfileDto,
  ): Promise<UserResponseDto> {
    const user = await this.usersRepository.findByAuth0UserId(auth0UserId);
    if (!user) {
      throw new AppError('User not found', HTTP_STATUS.NOT_FOUND, ErrorCode.USER_NOT_FOUND);
    }

    const updated = await this.usersRepository.update(user.id, dto);

    // Invalidate user cache on profile update
    await this.authCacheService.invalidateUser(auth0UserId);

    await this.auditLogsService.log({
      actorUserId: user.id,
      action: 'USER_PROFILE_UPDATED',
      resource: 'user',
      resourceId: user.id,
      status: 'SUCCESS',
      metadata: { updates: dto },
    });

    const context = await this.authCacheService.getUserContext(auth0UserId);
    return this.mapToDto(updated, context?.roles, context?.permissions);
  }

  async getUsers(query: UserQueryFilter): Promise<PaginatedResult<UserResponseDto>> {
    const result = await this.usersRepository.findMany(query);

    return {
      data: result.data.map((u) => this.mapToDto(u)),
      pagination: result.pagination,
    };
  }

  async getUserById(id: string): Promise<UserResponseDto> {
    const user = await this.usersRepository.findById(id);
    if (!user) {
      throw new AppError('User not found', HTTP_STATUS.NOT_FOUND, ErrorCode.USER_NOT_FOUND);
    }

    const context = await this.authCacheService.getUserContext(user.auth0UserId);
    return this.mapToDto(user, context?.roles, context?.permissions);
  }

  async updateUser(
    id: string,
    dto: AdminUpdateUserDto,
    actorUserId?: string,
  ): Promise<UserResponseDto> {
    const user = await this.usersRepository.findById(id);
    if (!user) {
      throw new AppError('User not found', HTTP_STATUS.NOT_FOUND, ErrorCode.USER_NOT_FOUND);
    }

    const updated = await this.usersRepository.update(id, dto);

    // Invalidate user cache on administrative update
    await this.authCacheService.invalidateUser(user.auth0UserId);

    await this.auditLogsService.log({
      actorUserId,
      action: 'ADMIN_USER_UPDATED',
      resource: 'user',
      resourceId: id,
      status: 'SUCCESS',
      metadata: { updates: dto },
    });

    const context = await this.authCacheService.getUserContext(user.auth0UserId);
    return this.mapToDto(updated, context?.roles, context?.permissions);
  }

  async updateUserStatus(
    id: string,
    dto: UpdateUserStatusDto,
    actorUserId?: string,
  ): Promise<UserResponseDto> {
    const user = await this.usersRepository.findById(id);
    if (!user) {
      throw new AppError('User not found', HTTP_STATUS.NOT_FOUND, ErrorCode.USER_NOT_FOUND);
    }

    const updated = await this.usersRepository.update(id, dto);

    // Invalidate user cache on status update
    await this.authCacheService.invalidateUser(user.auth0UserId);

    await this.auditLogsService.log({
      actorUserId,
      action: 'USER_STATUS_UPDATED',
      resource: 'user',
      resourceId: id,
      status: 'SUCCESS',
      metadata: { isActive: dto.isActive, isBlocked: dto.isBlocked },
    });

    const context = await this.authCacheService.getUserContext(user.auth0UserId);
    return this.mapToDto(updated, context?.roles, context?.permissions);
  }

  private mapToDto(
    user: ApplicationUserRecord,
    roles?: string[],
    permissions?: string[],
  ): UserResponseDto {
    return {
      id: user.id,
      auth0UserId: user.auth0UserId,
      email: user.email,
      emailVerified: user.emailVerified,
      firstName: user.firstName,
      lastName: user.lastName,
      displayName: user.displayName,
      profilePicture: user.profilePicture,
      isActive: user.isActive,
      isBlocked: user.isBlocked,
      lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
      ...(roles !== undefined && { roles }),
      ...(permissions !== undefined && { permissions }),
    };
  }
}
