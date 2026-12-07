import type { Routes } from '@angular/router';
import { guestGuard } from '../../core/guards/auth.guard';

export const AUTHENTICATION_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'login',
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./pages/login/login.page').then((m) => m.LoginPageComponent),
    title: 'Sign In — Auth0 Angular Client',
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./pages/register/register.page').then((m) => m.RegisterPageComponent),
    title: 'Create Account — Auth0 Angular Client',
  },
  {
    path: 'callback',
    loadComponent: () =>
      import('./pages/callback/callback.page').then((m) => m.AuthCallbackPageComponent),
    title: 'Completing Sign In — Auth0 Angular Client',
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./pages/forgot-password/forgot-password.page').then(
        (m) => m.ForgotPasswordPageComponent,
      ),
    title: 'Forgot Password — Auth0 Angular Client',
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./pages/reset-password/reset-password.page').then(
        (m) => m.ResetPasswordPageComponent,
      ),
    title: 'Reset Password — Auth0 Angular Client',
  },
  {
    path: 'verify-email',
    loadComponent: () =>
      import('./pages/verify-email/verify-email.page').then((m) => m.VerifyEmailPageComponent),
    title: 'Verify Email — Auth0 Angular Client',
  },
];
