import { Injectable } from '@nestjs/common';
import { appConfig } from './config/app.config.js';

@Injectable()
export class AppService {
  getAppInfo() {
    return {
      name: appConfig.server.appName,
      version: appConfig.server.appVersion,
      status: 'operational',
      apiPrefix: appConfig.server.apiPrefix,
    };
  }
}
