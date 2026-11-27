import { Injectable } from '@nestjs/common';
import { PermissionsRepository } from './permissions.repository.js';
import { RolesRepository } from '../roles/roles.repository.js';
import { AuthCacheService } from '../../infrastructure/cache/auth-cache.service.js';
import { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import { AppError } from '../../common/utils/app-error.util.js';
import { HTTP_STATUS } from '../../common/constants/http-status.constants.js';
import { ErrorCode } from '../../common/enums/error-code.enum.js';
import { logger } from '../../services/logger.service.js';
import type {
  PermissionResponseDto,
  RolePermissionsResponseDto,
  PermissionRecord,
} from './permissions.types.js';

@Injectable()
export class PermissionsService {
  constructor(
    private readonly permissionsRepository: PermissionsRepository,
    private readonly rolesRepository: RolesRepository,
    private readonly authCacheService: AuthCacheService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async getPermissions(): Promise<PermissionResponseDto[]> {
    const permissions = await this.permissionsRepository.findAll();
    return permissions.map((p) => this.mapToDto(p));
  }

  async getRolePermissions(roleId: string): Promise<RolePermissionsResponseDto> {
    const role = await this.rolesRepository.findById(roleId);
    if (!role) {
      throw new AppError('Role not found', HTTP_STATUS.NOT_FOUND, ErrorCode.ROLE_NOT_FOUND);
    }

    const permissions = await this.permissionsRepository.findByRoleId(roleId);

    return {
      roleId: role.id,
      roleName: role.name,
      permissions: permissions.map((p) => this.mapToDto(p)),
    };
  }

  async updateRolePermissions(
    roleId: string,
    permissionIds: string[],
    actorUserId?: string,
  ): Promise<RolePermissionsResponseDto> {
    const role = await this.rolesRepository.findById(roleId);
    if (!role) {
      throw new AppError('Role not found', HTTP_STATUS.NOT_FOUND, ErrorCode.ROLE_NOT_FOUND);
    }

    // Validate that all specified permission IDs exist
    if (permissionIds.length > 0) {
      const existingPermissions = await this.permissionsRepository.findByIds(permissionIds);
      if (existingPermissions.length !== permissionIds.length) {
        throw new AppError(
          'One or more specified permission IDs do not exist',
          HTTP_STATUS.BAD_REQUEST,
          ErrorCode.INVALID_PERMISSION_IDS,
        );
      }
    }

    await this.permissionsRepository.setRolePermissions(roleId, permissionIds);

    // Invalidate all cached authorization contexts because role permissions changed
    await this.authCacheService.invalidateAll();

    await this.auditLogsService.log({
      actorUserId,
      action: 'ROLE_PERMISSIONS_UPDATED',
      resource: 'role_permission',
      resourceId: roleId,
      status: 'SUCCESS',
      metadata: { roleName: role.name, permissionIds },
    });

    logger.info(
      { actorUserId, roleId, roleName: role.name, permissionIds },
      'Role permissions updated successfully',
    );

    const updatedPermissions = await this.permissionsRepository.findByRoleId(roleId);

    return {
      roleId: role.id,
      roleName: role.name,
      permissions: updatedPermissions.map((p) => this.mapToDto(p)),
    };
  }

  private mapToDto(permission: PermissionRecord): PermissionResponseDto {
    return {
      id: permission.id,
      name: permission.name,
      description: permission.description,
      createdAt: permission.createdAt.toISOString(),
      updatedAt: permission.updatedAt.toISOString(),
    };
  }
}
