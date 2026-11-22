import type { Context } from 'hono';
import { healthService } from './health.service.js';
import { formatSuccessResponse } from '../../common/utils/response.util.js';
import { HTTP_STATUS } from '../../common/constants/http-status.constants.js';

export class HealthController {
  getHealth(c: Context) {
    const health = healthService.getBasicHealth();
    return c.json(
      formatSuccessResponse(health, 'Health check passed', HTTP_STATUS.OK),
      HTTP_STATUS.OK,
    );
  }

  getLiveness(c: Context) {
    const liveness = healthService.getLiveness();
    return c.json(liveness, HTTP_STATUS.OK);
  }

  async getReadiness(c: Context) {
    const readiness = await healthService.getReadiness();
    const statusCode = readiness.ready ? HTTP_STATUS.OK : HTTP_STATUS.SERVICE_UNAVAILABLE;
    return c.json(readiness, statusCode as any);
  }

  async getDependencies(c: Context) {
    const dependencies = await healthService.getDependencies();
    const statusCode = dependencies.status === 'unhealthy' ? HTTP_STATUS.SERVICE_UNAVAILABLE : HTTP_STATUS.OK;
    return c.json(
      formatSuccessResponse(dependencies, 'Dependency health status retrieved', statusCode),
      statusCode as any,
    );
  }
}

export const healthController = new HealthController();
