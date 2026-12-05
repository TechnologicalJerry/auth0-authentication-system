import type { AppEnvironment } from './environment.model';

/**
 * Production baseline environment configuration.
 * Replace placeholder values at deploy/CI time; never store secrets or client_secret values here.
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
    redirectUri: 'https://app.example.com/auth/callback',
    logoutUri: 'https://app.example.com',
    rolesClaimNamespace: 'https://api.auth0-auth-system.local/roles',
  },
  api: {
    baseUrl: 'https://api.example.com/api/v1',
    timeoutMs: 15_000,
  },
};
