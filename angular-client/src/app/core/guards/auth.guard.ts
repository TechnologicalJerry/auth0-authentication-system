import { inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { Router, type CanActivateFn } from '@angular/router';
import { filter, map, take } from 'rxjs';
import { sanitizeReturnUrl } from '../config/auth0.config';
import { APP_ROUTES } from '../config/routes.constants';
import { AuthStateService } from '../services/auth-state.service';
import { PlatformService } from '../services/platform.service';

/**
 * Functional route guard protecting authenticated routes (/dashboard, /profile, /sessions).
 *
 * SSR SECURITY BOUNDARY:
 * Browser Auth0 tokens are unavailable during server rendering; SSR prerenders a safe
 * unauthenticated loading skeleton while client hydration enforces login redirect.
 * Backend APIs enforce authoritative authentication independently.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const platform = inject(PlatformService);
  const authState = inject(AuthStateService);
  const router = inject(Router);

  if (!platform.isBrowser) {
    return true;
  }

  return toObservable(authState.isReady).pipe(
    filter(Boolean),
    take(1),
    map(() => {
      if (authState.isAuthenticated()) {
        return true;
      }

      const safeReturnUrl = sanitizeReturnUrl(state.url, APP_ROUTES.DASHBOARD);
      return router.createUrlTree([APP_ROUTES.AUTH_LOGIN], {
        queryParams: { returnUrl: safeReturnUrl },
      });
    }),
  );
};

/**
 * Functional route guard keeping already-authenticated users out of guest login/signup screens.
 */
export const guestGuard: CanActivateFn = () => {
  const platform = inject(PlatformService);
  const authState = inject(AuthStateService);
  const router = inject(Router);

  if (!platform.isBrowser) {
    return true;
  }

  return toObservable(authState.isReady).pipe(
    filter(Boolean),
    take(1),
    map(() => {
      if (!authState.isAuthenticated()) {
        return true;
      }
      return router.createUrlTree([APP_ROUTES.DASHBOARD]);
    }),
  );
};
