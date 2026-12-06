import type { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { APP_ENVIRONMENT } from '../config/app.config.tokens';

/**
 * Functional HTTP interceptor attaching standard JSON headers to outbound API calls.
 * Bearer access token injection will extend this chain in Phase 2.
 */
export const apiHeadersInterceptor: HttpInterceptorFn = (req, next) => {
  const env = inject(APP_ENVIRONMENT);
  const baseUrl = env.api.baseUrl.replace(/\/+$/, '');

  if (!req.url.startsWith(baseUrl)) {
    return next(req);
  }

  const nextReq = req.clone({
    setHeaders: {
      Accept: 'application/json',
      'X-Client-App': env.appShortName,
    },
  });

  return next(nextReq);
};
