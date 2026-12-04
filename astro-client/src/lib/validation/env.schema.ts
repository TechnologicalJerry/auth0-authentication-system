import { z } from 'zod';

/**
 * Runtime validation schema for public Astro environment variables.
 * Only PUBLIC_* variables are permitted here so private Auth0 secrets
 * are never exposed to client-side browser bundles.
 */
export const envSchema = z.object({
  PUBLIC_APP_ENV: z
    .enum(['development', 'staging', 'production'])
    .default('development'),
  PUBLIC_SITE_URL: z
    .string()
    .trim()
    .url('PUBLIC_SITE_URL must be a valid URL')
    .default('http://localhost:4321'),
  PUBLIC_AUTH0_DOMAIN: z
    .string()
    .trim()
    .min(1, 'PUBLIC_AUTH0_DOMAIN cannot be empty')
    .default('dev-example.us.auth0.com'),
  PUBLIC_AUTH0_CLIENT_ID: z
    .string()
    .trim()
    .min(1, 'PUBLIC_AUTH0_CLIENT_ID cannot be empty')
    .default('placeholder_client_id'),
  PUBLIC_AUTH0_AUDIENCE: z
    .string()
    .trim()
    .url('PUBLIC_AUTH0_AUDIENCE must be a valid URI')
    .default('https://api.auth0-auth-system.local'),
  PUBLIC_AUTH0_REDIRECT_URI: z
    .string()
    .trim()
    .url('PUBLIC_AUTH0_REDIRECT_URI must be a valid callback URL')
    .default('http://localhost:4321/auth/callback'),
  PUBLIC_API_BASE_URL: z
    .string()
    .trim()
    .url('PUBLIC_API_BASE_URL must be a valid API URL')
    .default('http://localhost:3000/api/v1'),
  PUBLIC_AUTH0_ROLES_NAMESPACE: z
    .string()
    .trim()
    .url('PUBLIC_AUTH0_ROLES_NAMESPACE must be a valid claim namespace URI')
    .default('https://api.auth0-auth-system.local/roles'),
});

export type PublicEnvConfig = z.infer<typeof envSchema>;
