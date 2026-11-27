import { Injectable } from '@nestjs/common';
import { RolesRepository } from './roles.repository.js';
import { UsersRepository } from '../users/users.repository.js';
import { AuthCacheService } from '../../infrastructure/cache/auth-cache.service.js';
import { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import { AppError } from '../../common/utils/app-error.util.js';
import { HTTP_STATUS } from '../../common/constants/http-status.constants.js';
import { ErrorCode } from '../../common/enums/error-code.enum.js';
import { SYSTEM_ROLES } from '../../common/constants/roles.constants.js';
import { logger } from '../../services/logger.service.js';
import type {
  RoleResponseDto,
  CreateRoleDto,
  UpdateRoleDto,
  UserRoleAssignmentResponseDto,
} from './roles.types.js';

@Injectable()
export class RolesService {
  constructor(
    private readonly rolesRepository: RolesRepository,
    private readonly usersRepository: UsersRepository,
    private readonly authCacheService: AuthCacheService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async getRoles(): Promise<RoleResponseDto[]> {
    const roles = await this.rolesRepository.findAll();
    return roles.map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      isSystem: r.isSystem,
      isActive: r.isActive,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
      permissions: r.permissions,
      userCount: r._count.userRoles,
    }));
  }

  async getRoleById(id: string): Promise<RoleResponseDto> {
    const role = await this.rolesRepository.findById(id);
    if (!role) {
      throw new AppError('Role not found', HTTP_STATUS.NOT_FOUND, ErrorCode.ROLE_NOT_FOUND);
    }

    return {
      id: role.id,
      name: role.name,
      description: role.description,
      isSystem: role.isSystem,
      isActive: role.isActive,
      createdAt: role.createdAt.toISOString(),
      updatedAt: role.updatedAt.toISOString(),
      permissions: role.permissions,
      userCount: role._count.userRoles,
    };
  }

  async createRole(dto: CreateRoleDto, actorUserId?: string): Promise<RoleResponseDto> {
    const existing = await this.rolesRepository.findByName(dto.name);
    if (existing) {
      throw new AppError(
        `Role with name '${dto.name}' already exists`,
        HTTP_STATUS.CONFLICT,
        ErrorCode.ROLE_ALREADY_EXISTS,
      );
    }

    const created = await this.rolesRepository.create({
      name: dto.name,
      description: dto.description,
      isSystem: false,
      permissionIds: dto.permissionIds,
    });

    await this.auditLogsService.log({
      actorUserId,
      action: 'ROLE_CREATED',
      resource: 'role',
      resourceId: created.id,
      status: 'SUCCESS',
      metadata: { name: dto.name, description: dto.description },
    });

    logger.info(
      { actorUserId, roleId: created.id, name: dto.name },
      'Role created successfully',
    );

    return this.getRoleById(created.id);
  }

  async updateRole(id: string, dto: UpdateRoleDto, actorUserId?: string): Promise<RoleResponseDto> {
    const role = await this.rolesRepository.findById(id);
    if (!role) {
      throw new AppError('Role not found', HTTP_STATUS.NOT_FOUND, ErrorCode.ROLE_NOT_FOUND);
    }

    if (role.isSystem && dto.name && dto.name !== role.name) {
      throw new AppError(
        'System role names cannot be modified',
        HTTP_STATUS.FORBIDDEN,
        ErrorCode.CANNOT_MODIFY_SYSTEM_ROLE,
      );
    }

    if (dto.name && dto.name !== role.name) {
      const existing = await this.rolesRepository.findByName(dto.name);
      if (existing) {
        throw new AppError(
          `Role with name '${dto.name}' already exists`,
          HTTP_STATUS.CONFLICT,
          ErrorCode.ROLE_ALREADY_EXISTS,
        );
      }
    }

    await this.rolesRepository.update(id, {
      ...(dto.name && { name: dto.name }),
      ...(dto.description !== undefined && { description: dto.description }),
      ...(dto.isActive !== undefined && { isActive: dto.isActive }),
    });

    // Invalidate caches for all users since role metadata changed
    await this.authCacheService.invalidateAll();

    await this.auditLogsService.log({
      actorUserId,
      action: 'ROLE_UPDATED',
      resource: 'role',
      resourceId: id,
      status: 'SUCCESS',
      metadata: { updates: dto },
    });

    logger.info(
      { actorUserId, roleId: id, updates: dto },
      'Role updated successfully',
    );

    return this.getRoleById(id);
  }

  async deleteRole(id: string, actorUserId?: string): Promise<void> {
    const role = await this.rolesRepository.findById(id);
    if (!role) {
      throw new AppError('Role not found', HTTP_STATUS.NOT_FOUND, ErrorCode.ROLE_NOT_FOUND);
    }

    if (role.isSystem) {
      throw new AppError(
        'System roles cannot be deleted',
        HTTP_STATUS.FORBIDDEN,
        ErrorCode.CANNOT_DELETE_SYSTEM_ROLE,
      );
    }

    if (role._count.userRoles > 0) {
      throw new AppError(
        'Cannot delete role that is currently assigned to users. Revoke all assignments first.',
        HTTP_STATUS.CONFLICT,
        ErrorCode.ROLE_IN_USE,
      );
    }

    await this.rolesRepository.delete(id);
    await this.authCacheService.invalidateAll();

    await this.auditLogsService.log({
      actorUserId,
      action: 'ROLE_DELETED',
      resource: 'role',
      resourceId: id,
      status: 'SUCCESS',
      metadata: { roleName: role.name },
    });

    logger.info(
      { actorUserId, roleId: id, roleName: role.name },
      'Role deleted successfully',
    );
  }

  async assignRoleToUser(
    userId: string,
    roleId: string,
    actorUserId?: string,
    actorRoles: string[] = [],
  ): Promise<UserRoleAssignmentResponseDto> {
    const user = await this.usersRepository.findById(userId);
    if (!user) {
      throw new AppError('User not found', HTTP_STATUS.NOT_FOUND, ErrorCode.USER_NOT_FOUND);
    }

    const role = await this.rolesRepository.findById(roleId);
    if (!role) {
      throw new AppError('Role not found', HTTP_STATUS.NOT_FOUND, ErrorCode.ROLE_NOT_FOUND);
    }

    if (!role.isActive) {
      throw new AppError('Cannot assign an inactive role', HTTP_STATUS.BAD_REQUEST, ErrorCode.BAD_REQUEST);
    }

    // Safeguard: Only SUPER_ADMIN can assign the SUPER_ADMIN role
    if (role.name === SYSTEM_ROLES.SUPER_ADMIN && !actorRoles.includes(SYSTEM_ROLES.SUPER_ADMIN)) {
      throw new AppError(
        'Only a SUPER_ADMIN can assign the SUPER_ADMIN role',
        HTTP_STATUS.FORBIDDEN,
        ErrorCode.SUPER_ADMIN_ASSIGNMENT_DENIED,
      );
    }

    const existing = await this.rolesRepository.findUserRole(userId, roleId);
    if (existing) {
      throw new AppError('User already has this role assigned', HTTP_STATUS.CONFLICT, ErrorCode.RESOURCE_ALREADY_EXISTS);
    }

    const assignment = await this.rolesRepository.assignRoleToUser(userId, roleId);

    // Invalidate user cache on role assignment
    await this.authCacheService.invalidateUser(user.auth0UserId);

    await this.auditLogsService.log({
      actorUserId,
      action: 'USER_ROLE_ASSIGNED',
      resource: 'user_role',
      resourceId: userId,
      status: 'SUCCESS',
      metadata: { roleId, roleName: role.name },
    });

    logger.info(
      { actorUserId, userId, roleId, roleName: role.name },
      'Role assigned to user successfully',
    );

    return {
      userId: assignment.userId,
      roleId: assignment.roleId,
      roleName: assignment.role.name,
      assignedAt: assignment.createdAt.toISOString(),
    };
  }

  async revokeRoleFromUser(
    userId: string,
    roleId: string,
    actorUserId?: string,
    _actorRoles: string[] = [],
  ): Promise<void> {
    const user = await this.usersRepository.findById(userId);
    if (!user) {
      throw new AppError('User not found', HTTP_STATUS.NOT_FOUND, ErrorCode.USER_NOT_FOUND);
    }

    const role = await this.rolesRepository.findById(roleId);
    if (!role) {
      throw new AppError('Role not found', HTTP_STATUS.NOT_FOUND, ErrorCode.ROLE_NOT_FOUND);
    }

    const existing = await this.rolesRepository.findUserRole(userId, roleId);
    if (!existing) {
      throw new AppError('Role is not assigned to this user', HTTP_STATUS.NOT_FOUND, ErrorCode.RESOURCE_NOT_FOUND);
    }

    // Safeguard: Prevent revoking the last SUPER_ADMIN
    if (role.name === SYSTEM_ROLES.SUPER_ADMIN) {
      const superAdminCount = await this.rolesRepository.countUsersWithRole(SYSTEM_ROLES.SUPER_ADMIN);
      if (superAdminCount <= 1) {
        throw new AppError(
          'Cannot revoke the last SUPER_ADMIN role in the system',
          HTTP_STATUS.FORBIDDEN,
          ErrorCode.LAST_SUPER_ADMIN_REVOCATION,
        );
      }
    }

    await this.rolesRepository.removeRoleFromUser(userId, roleId);

    // Invalidate user cache on role revocation
    await this.authCacheService.invalidateUser(user.auth0UserId);

    await this.auditLogsService.log({
      actorUserId,
      action: 'USER_ROLE_REVOKED',
      resource: 'user_role',
      resourceId: userId,
      status: 'SUCCESS',
      metadata: { roleId, roleName: role.name },
    });

    logger.info(
      { actorUserId, userId, roleId, roleName: role.name },
      'Role revoked from user successfully',
    );
  }
}
