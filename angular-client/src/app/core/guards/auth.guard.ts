import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { APP_ROUTES } from '../config/routes.constants';
import { AuthStateService } from '../services/auth-state.service';

/**
 * Route guard foundation for protected views (/dashboard, /profile, /sessions).
 *
 * Phase 1 Architecture Behavior:
 * While Phase 1 builds navigable structural foundations before Auth0 login exists,
 * `authState.enforcementEnabled()` remains false so previewing the workspace shell works.
 * Phase 2 flips enforcement on so unauthenticated requests redirect cleanly with returnUrl.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const authState = inject(AuthStateService);
  const router = inject(Router);

  if (!authState.enforcementEnabled()) {
    return true;
  }

  if (authState.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree([APP_ROUTES.AUTH_LOGIN], {
    queryParams: { returnUrl: state.url },
  });
};

/**
 * Route guard foundation preventing authenticated users from revisiting login/register forms.
 */
export const guestGuard: CanActivateFn = () => {
  const authState = inject(AuthStateService);
  const router = inject(Router);

  if (!authState.enforcementEnabled() || !authState.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree([APP_ROUTES.DASHBOARD]);
};
