import type { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '@auth0/auth0-angular';
import { catchError, filter, switchMap, take, throwError } from 'rxjs';
import { APP_ENVIRONMENT } from '../config/app.config.tokens';
import { isTrustedApiUrl } from '../config/auth0.config';
import type { NormalizedAppError } from '../models/api-response.model';
import { NotificationService } from '../services/notification.service';
import { PlatformService } from '../services/platform.service';

/**
 * Functional HTTP interceptor attaching Auth0 Bearer access tokens strictly
 * to explicitly configured trusted backend API origins.
 *
 * Security guarantees:
 * - Never executes browser token lookup during SSR.
 * - Never sends access tokens to third-party or arbitrary URLs.
 * - Never reads or writes tokens in localStorage or sessionStorage.
 * - Never logs raw JWTs or performs automatic infinite retries on failure.
 */
export const authTokenInterceptor: HttpInterceptorFn = (req, next) => {
  const platform = inject(PlatformService);
  const env = inject(APP_ENVIRONMENT);
  const auth0 = inject(AuthService, { optional: true });
  const notifications = inject(NotificationService);

  if (!platform.isBrowser || !auth0 || !isTrustedApiUrl(req.url, env)) {
    return next(req);
  }

  return auth0.isLoading$.pipe(
    filter((loading) => !loading),
    take(1),
    switchMap(() => auth0.isAuthenticated$.pipe(take(1))),
    switchMap((isAuthenticated) => {
      if (!isAuthenticated) {
        return next(req);
      }

      return auth0
        .getAccessTokenSilently({
          authorizationParams: {
            audience: env.auth0.audience || undefined,
            scope: env.auth0.scope,
          },
        })
        .pipe(
          switchMap((token) => {
            if (!token) {
              return next(req);
            }
            const authenticatedReq = req.clone({
              setHeaders: {
                Authorization: `Bearer ${token}`,
              },
            });
            return next(authenticatedReq);
          }),
          catchError((err: unknown) => {
            const description =
              err && typeof err === 'object' && 'error_description' in err
                ? String((err as { error_description?: unknown }).error_description)
                : err instanceof Error
                  ? err.message
                  : 'Unable to acquire a valid access token silently.';

            const normalized: NormalizedAppError = {
              statusCode: 401,
              code: 'TOKEN_ACQUISITION_FAILED',
              message: description,
              timestamp: new Date().toISOString(),
              retryable: false,
            };

            notifications.error('Session Token Error', normalized.message);
            return throwError(() => normalized);
          }),
        );
    }),
  );
};
