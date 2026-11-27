import { Controller, Get, UseGuards } from '@nestjs/common';
import { AdminService } from './admin.service.js';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { SYSTEM_ROLES } from '../../common/constants/roles.constants.js';

@Controller('admin')
@UseGuards(AuthGuard, RolesGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  @Roles(SYSTEM_ROLES.SUPER_ADMIN, SYSTEM_ROLES.ADMIN)
  async getDashboard() {
    return this.adminService.getDashboardStatistics();
  }

  @Get('users/statistics')
  @Roles(SYSTEM_ROLES.SUPER_ADMIN, SYSTEM_ROLES.ADMIN)
  async getUserStatistics() {
    return this.adminService.getUserStatistics();
  }

  @Get('roles/statistics')
  @Roles(SYSTEM_ROLES.SUPER_ADMIN, SYSTEM_ROLES.ADMIN)
  async getRoleStatistics() {
    return this.adminService.getRoleStatistics();
  }
}
