import { ErrorHandler, Injectable, inject } from '@angular/core';
import { APP_ENVIRONMENT } from '../config/app.config.tokens';
import { NotificationService } from './notification.service';
import { PlatformService } from './platform.service';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly env = inject(APP_ENVIRONMENT);
  private readonly notifications = inject(NotificationService);
  private readonly platform = inject(PlatformService);

  public handleError(error: unknown): void {
    const message =
      error instanceof Error && error.message
        ? error.message
        : 'An unexpected application error occurred.';

    if (this.platform.isBrowser) {
      this.notifications.error('Unexpected Error', message);
    }

    if (this.env.enableDebugLogs) {
      console.error('[GlobalErrorHandler]', error);
    }
  }
}
