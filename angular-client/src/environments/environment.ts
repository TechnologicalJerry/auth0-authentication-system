import type { AppEnvironment } from './environment.model';

/**
 * Production baseline environment configuration.
 * Replace placeholder values at build/CI time; never store client_secret or Management API tokens here.
 */
export const environment: AppEnvironment = {
  production: true,
  name: 'production',
  appName: 'Auth0 Authentication System',
  appShortName: 'Auth0 Angular',
  enableDebugLogs: false,
  auth0: {
    domain: 'your-tenant.us.auth0.com',
    clientId: 'your_auth0_spa_client_id',
    audience: 'https://api.auth0-auth-system.local',
    scope: 'openid profile email',
    redirectUri: 'https://app.example.com/auth/callback',
    logoutUri: 'https://app.example.com',
    rolesClaimNamespace: 'https://api.auth0-auth-system.local/roles',
    dbConnection: 'Username-Password-Authentication',
  },
  api: {
    baseUrl: 'https://api.example.com/api/v1',
    trustedOrigins: ['https://api.example.com'],
    timeoutMs: 15_000,
  },
};
