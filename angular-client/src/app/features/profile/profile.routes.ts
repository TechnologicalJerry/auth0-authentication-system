import type { Routes } from '@angular/router';

export const PROFILE_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/profile-overview.page').then((m) => m.ProfileOverviewPageComponent),
    title: 'Profile — Auth0 Angular Client',
  },
];
