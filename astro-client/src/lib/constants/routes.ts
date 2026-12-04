/**
 * Centralized route constants across public, authenticated, account, administrative, and error views.
 */
export const APP_ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  SIGNUP: '/signup',
  AUTH_CALLBACK: '/auth/callback',

  DASHBOARD: '/dashboard',
  PROFILE: '/profile',

  ACCOUNT: '/account',
  ACCOUNT_PROFILE: '/account/profile',
  ACCOUNT_SECURITY: '/account/security',
  ACCOUNT_SECURITY_MFA: '/account/security/mfa',
  ACCOUNT_SECURITY_PASSKEYS: '/account/security/passkeys',
  ACCOUNT_CONNECTIONS: '/account/connections',
  ACCOUNT_SESSIONS: '/account/sessions',
  ACCOUNT_PREFERENCES: '/account/preferences',
  ACCOUNT_VERIFY_EMAIL: '/account/verify-email',
  ACCOUNT_AUTHORIZATION: '/account/authorization',

  ADMIN: '/admin',
  ADMIN_USERS: '/admin/users',
  ADMIN_ROLES: '/admin/roles',
  ADMIN_PERMISSIONS: '/admin/permissions',
  ADMIN_SESSIONS: '/admin/sessions',
  ADMIN_AUDIT_LOGS: '/admin/audit-logs',
  ADMIN_SECURITY_EVENTS: '/admin/security-events',
  ADMIN_ANALYTICS: '/admin/analytics',
  ADMIN_SETTINGS: '/admin/settings',

  FORBIDDEN: '/forbidden',
  ERROR_401: '/error/401',
  ERROR_403: '/error/403',
  ERROR_404: '/error/404',
  ERROR_500: '/error/500',
  NOT_FOUND: '/error/404',
} as const;

export type AppRoutePath = (typeof APP_ROUTES)[keyof typeof APP_ROUTES];
