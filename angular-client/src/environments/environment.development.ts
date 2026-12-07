import type { AppEnvironment } from './environment.model';

/**
 * Local development environment configuration.
 * Swapped via angular.json fileReplacements during ng serve / development build.
 */
export const environment: AppEnvironment = {
  production: false,
  name: 'development',
  appName: 'Auth0 Authentication System',
  appShortName: 'Auth0 Angular',
  enableDebugLogs: true,
  auth0: {
    domain: 'dev-example.us.auth0.com',
    clientId: 'dev_auth0_spa_client_id',
    audience: 'https://api.auth0-auth-system.local',
    scope: 'openid profile email',
    redirectUri: 'http://localhost:4200/auth/callback',
    logoutUri: 'http://localhost:4200',
    rolesClaimNamespace: 'https://api.auth0-auth-system.local/roles',
    dbConnection: 'Username-Password-Authentication',
  },
  api: {
    baseUrl: 'http://localhost:3000/api/v1',
    trustedOrigins: ['http://localhost:3000'],
    timeoutMs: 15_000,
  },
};
