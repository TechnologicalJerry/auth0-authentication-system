import { Injectable } from '@nestjs/common';
import { appConfig } from '../../config/app.config.js';
import { DatabaseService } from '../../database/database.service.js';
import type {
  BasicHealthResponse,
  LivenessResponse,
  ReadinessResponse,
} from './health.types.js';

@Injectable()
export class HealthService {
  constructor(private readonly databaseService: DatabaseService) {}

  getBasicHealth(): BasicHealthResponse {
    return {
      appName: appConfig.server.appName,
      version: appConfig.server.appVersion,
      environment: appConfig.env.NODE_ENV,
      status: 'healthy',
      timestamp: new Date().toISOString(),
    };
  }

  getLiveness(): LivenessResponse {
    const memory = process.memoryUsage();
    return {
      status: 'live',
      uptimeSeconds: Math.floor(process.uptime()),
      memoryUsage: {
        rssMb: Math.round((memory.rss / (1024 * 1024)) * 100) / 100,
        heapUsedMb: Math.round((memory.heapUsed / (1024 * 1024)) * 100) / 100,
        heapTotalMb: Math.round((memory.heapTotal / (1024 * 1024)) * 100) / 100,
      },
      timestamp: new Date().toISOString(),
    };
  }

  async getReadiness(): Promise<ReadinessResponse> {
    const isDbHealthy = await this.databaseService.isHealthy();
    const ready = isDbHealthy;

    return {
      ready,
      status: ready ? 'ready' : 'not_ready',
      components: {
        database: { status: isDbHealthy ? 'healthy' : 'unhealthy' },
      },
      timestamp: new Date().toISOString(),
    };
  }
}
