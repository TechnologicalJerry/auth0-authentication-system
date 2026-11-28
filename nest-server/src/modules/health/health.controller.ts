import { Controller, Get, Res, HttpStatus } from '@nestjs/common';
import type { Response } from 'express';
import { HealthService } from './health.service.js';
import { formatSuccessResponse } from '../../common/utils/response.util.js';
import { HTTP_STATUS } from '../../common/constants/http-status.constants.js';

@Controller()
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get('health')
  getHealth() {
    const health = this.healthService.getBasicHealth();
    return formatSuccessResponse(health, 'Health check passed', HTTP_STATUS.OK);
  }

  @Get(['health/live', 'live'])
  getLiveness() {
    return this.healthService.getLiveness();
  }

  @Get(['health/ready', 'ready'])
  async getReadiness(@Res() res: Response) {
    const readiness = await this.healthService.getReadiness();
    const statusCode = readiness.ready
      ? HttpStatus.OK
      : HttpStatus.SERVICE_UNAVAILABLE;
    return res.status(statusCode).json(readiness);
  }

  @Get('health/dependencies')
  async getDependencies() {
    const dependencies = await this.healthService.getDependencies();
    return formatSuccessResponse(dependencies, 'Dependency status evaluated', HTTP_STATUS.OK);
  }
}
