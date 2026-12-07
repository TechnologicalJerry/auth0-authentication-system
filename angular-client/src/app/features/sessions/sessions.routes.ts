import type { Routes } from '@angular/router';

export const SESSIONS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/sessions-overview.page').then((m) => m.SessionsOverviewPageComponent),
    title: 'Sessions — Auth0 Angular Client',
  },
];
