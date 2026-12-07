import type { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { AuthLayoutComponent } from './layouts/auth-layout/auth-layout.component';
import { MainLayoutComponent } from './layouts/main-layout/main-layout.component';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'dashboard',
  },
  {
    path: 'auth',
    component: AuthLayoutComponent,
    loadChildren: () =>
      import('./features/authentication/authentication.routes').then(
        (m) => m.AUTHENTICATION_ROUTES,
      ),
  },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard',
        loadChildren: () =>
          import('./features/dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES),
      },
      {
        path: 'profile',
        loadChildren: () =>
          import('./features/profile/profile.routes').then((m) => m.PROFILE_ROUTES),
      },
      {
        path: 'sessions',
        loadChildren: () =>
          import('./features/sessions/sessions.routes').then((m) => m.SESSIONS_ROUTES),
      },
    ],
  },
  {
    path: 'error/403',
    loadComponent: () =>
      import('./features/errors/pages/unauthorized.page').then((m) => m.UnauthorizedPageComponent),
    title: '403 Forbidden — Auth0 Angular Client',
  },
  {
    path: 'error/404',
    loadComponent: () =>
      import('./features/errors/pages/not-found.page').then((m) => m.NotFoundPageComponent),
    title: '404 Not Found — Auth0 Angular Client',
  },
  {
    path: '**',
    loadComponent: () =>
      import('./features/errors/pages/not-found.page').then((m) => m.NotFoundPageComponent),
    title: '404 Not Found — Auth0 Angular Client',
  },
];
