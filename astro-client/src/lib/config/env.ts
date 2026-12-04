import { envSchema, type PublicEnvConfig } from '../validation/env.schema';

/**
 * Parses and validates Astro's import.meta.env using Zod.
 * Accepts an optional source object for deterministic unit testing.
 */
export function parsePublicEnv(source: Record<string, unknown> = import.meta.env): PublicEnvConfig {
  const raw = {
    PUBLIC_APP_ENV: source['PUBLIC_APP_ENV'] || undefined,
    PUBLIC_SITE_URL: source['PUBLIC_SITE_URL'] || undefined,
    PUBLIC_AUTH0_DOMAIN: source['PUBLIC_AUTH0_DOMAIN'] || undefined,
    PUBLIC_AUTH0_CLIENT_ID: source['PUBLIC_AUTH0_CLIENT_ID'] || undefined,
    PUBLIC_AUTH0_AUDIENCE: source['PUBLIC_AUTH0_AUDIENCE'] || undefined,
    PUBLIC_AUTH0_REDIRECT_URI: source['PUBLIC_AUTH0_REDIRECT_URI'] || undefined,
    PUBLIC_API_BASE_URL: source['PUBLIC_API_BASE_URL'] || undefined,
    PUBLIC_AUTH0_ROLES_NAMESPACE: source['PUBLIC_AUTH0_ROLES_NAMESPACE'] || undefined,
  };

  const result = envSchema.safeParse(raw);

  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid astro-client environment configuration: ${formatted}`);
  }

  return result.data;
}

export const publicEnv: PublicEnvConfig = parsePublicEnv();

/**
 * Checks whether non-placeholder Auth0 credentials have been supplied.
 */
export function isAuth0EnvConfigured(env: PublicEnvConfig = publicEnv): boolean {
  return (
    env.PUBLIC_AUTH0_DOMAIN !== 'dev-example.us.auth0.com' &&
    env.PUBLIC_AUTH0_CLIENT_ID !== 'placeholder_client_id' &&
    env.PUBLIC_AUTH0_CLIENT_ID !== 'your_auth0_spa_client_id_here'
  );
}
