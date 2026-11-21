import type { Context } from 'hono';
import { adminService } from './admin.service.js';
import { formatSuccessResponse } from '../../common/utils/response.util.js';
import { HTTP_STATUS } from '../../common/constants/http-status.constants.js';

export class AdminController {
  async getDashboard(c: Context) {
    const stats = await adminService.getDashboardStatistics();
    return c.json(
      formatSuccessResponse(stats, 'Admin dashboard statistics retrieved', HTTP_STATUS.OK),
      HTTP_STATUS.OK,
    );
  }

  async getUserStatistics(c: Context) {
    const stats = await adminService.getUserStatistics();
    return c.json(
      formatSuccessResponse(stats, 'User statistics retrieved', HTTP_STATUS.OK),
      HTTP_STATUS.OK,
    );
  }

  async getRoleStatistics(c: Context) {
    const stats = await adminService.getRoleStatistics();
    return c.json(
      formatSuccessResponse(stats, 'Role statistics retrieved', HTTP_STATUS.OK),
      HTTP_STATUS.OK,
    );
  }
}

export const adminController = new AdminController();
