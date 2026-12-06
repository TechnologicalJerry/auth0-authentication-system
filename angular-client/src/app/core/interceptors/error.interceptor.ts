import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import type { ApiErrorResponse, NormalizedAppError } from '../models/api-response.model';
import { NotificationService } from '../services/notification.service';
import { PlatformService } from '../services/platform.service';

function normalizeHttpError(err: HttpErrorResponse): NormalizedAppError {
  const body = err.error as Partial<ApiErrorResponse> | null | undefined;
  const serverMessage =
    body && typeof body === 'object' && typeof body.message === 'string' && body.message.trim()
      ? body.message
      : null;

  if (err.status === 0) {
    return {
      statusCode: 0,
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the backend API server. Check connectivity and configuration.',
      timestamp: new Date().toISOString(),
      retryable: true,
    };
  }

  if (err.status === 401) {
    return {
      statusCode: 401,
      code: body?.errorCode ?? 'UNAUTHORIZED',
      message: serverMessage ?? 'Authentication session is missing or expired.',
      timestamp: new Date().toISOString(),
      retryable: false,
    };
  }

  if (err.status === 403) {
    return {
      statusCode: 403,
      code: body?.errorCode ?? 'FORBIDDEN',
      message: serverMessage ?? 'You lack the required role or permission for this operation.',
      timestamp: new Date().toISOString(),
      retryable: false,
    };
  }

  if (err.status === 429) {
    return {
      statusCode: 429,
      code: 'RATE_LIMITED',
      message: serverMessage ?? 'Too many requests. Please wait before retrying.',
      timestamp: new Date().toISOString(),
      retryable: true,
    };
  }

  return {
    statusCode: err.status,
    code: body?.errorCode ?? 'API_ERROR',
    message: serverMessage ?? `API request failed (${err.status}).`,
    timestamp: new Date().toISOString(),
    retryable: err.status >= 500,
  };
}

/**
 * Functional HTTP error interceptor normalizing backend failure responses without auto-retry loops.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const notifications = inject(NotificationService);
  const platform = inject(PlatformService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        const normalized = normalizeHttpError(error);
        if (platform.isBrowser && normalized.statusCode !== 404) {
          notifications.error(`Request Error (${normalized.code})`, normalized.message);
        }
        return throwError(() => normalized);
      }
      return throwError(() => error);
    }),
  );
};
