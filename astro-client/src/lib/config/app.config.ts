import type { Auth0ClientConfig } from '../../types/auth.types';
import { publicEnv, isAuth0EnvConfigured } from './env';

/**
 * Centralized application configuration for astro-client.
 * Security posture:
 * - Auth0 Universal Login with Authorization Code Flow + PKCE
 * - Access tokens held strictly in-memory via Auth0 SDK (never localStorage)
 * - No private client secrets or Auth0 Management API keys stored on the frontend
 */
export const appConfig = {
  app: {
    name: 'Auth0 Authentication System',
    shortName: 'Auth0 Astro',
    version: '1.0.0',
    environment: publicEnv.PUBLIC_APP_ENV,
    siteUrl: publicEnv.PUBLIC_SITE_URL.replace(/\/+$/, ''),
    phase: 5,
  },
  auth0: {
    domain: publicEnv.PUBLIC_AUTH0_DOMAIN,
    clientId: publicEnv.PUBLIC_AUTH0_CLIENT_ID,
    audience: publicEnv.PUBLIC_AUTH0_AUDIENCE,
    redirectUri: publicEnv.PUBLIC_AUTH0_REDIRECT_URI,
    scope: 'openid profile email',
    useRefreshTokens: true,
    cacheLocation: 'memory',
    isConfigured: isAuth0EnvConfigured(publicEnv),
  } satisfies Auth0ClientConfig & { scope: string; isConfigured: boolean },
  api: {
    baseUrl: publicEnv.PUBLIC_API_BASE_URL.replace(/\/+$/, ''),
    timeoutMs: 15000,
  },
} as const;

export type AppConfig = typeof appConfig;
