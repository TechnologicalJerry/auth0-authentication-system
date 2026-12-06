export const APP_ROUTES = {
  HOME: '/',
  AUTH_LOGIN: '/auth/login',
  AUTH_REGISTER: '/auth/register',
  AUTH_FORGOT_PASSWORD: '/auth/forgot-password',
  AUTH_RESET_PASSWORD: '/auth/reset-password',
  AUTH_VERIFY_EMAIL: '/auth/verify-email',
  AUTH_CALLBACK: '/auth/callback',
  DASHBOARD: '/dashboard',
  PROFILE: '/profile',
  SESSIONS: '/sessions',
  UNAUTHORIZED: '/error/403',
  NOT_FOUND: '/error/404',
} as const;
