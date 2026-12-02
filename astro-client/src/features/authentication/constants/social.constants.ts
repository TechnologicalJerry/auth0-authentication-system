export type SocialProviderId = 'google' | 'github' | 'microsoft' | 'apple' | 'facebook';

export interface SocialProviderConfig {
  id: SocialProviderId;
  label: string;
  /**
   * Standard Auth0 social connection name ONLY used if direct connection routing
   * is explicitly enabled for this tenant via environment configuration.
   */
  connection: string | null;
  enabled: boolean;
}

const rawEnv = import.meta.env as Record<string, string | undefined>;

function readConnectionOverride(envKey: string): string | null {
  const val = rawEnv[envKey]?.trim();
  return val ? val : null;
}

/**
 * Centralized social provider catalog.
 * Providers do NOT assume direct tenant connection names unless explicitly configured
 * via optional PUBLIC_AUTH0_CONNECTION_* variables; unconfigured providers fall back
 * cleanly to Auth0 Universal Login where enabled tenant connections are shown.
 */
export const SOCIAL_PROVIDERS: SocialProviderConfig[] = [
  {
    id: 'google',
    label: 'Google',
    connection: readConnectionOverride('PUBLIC_AUTH0_CONNECTION_GOOGLE'),
    enabled: Boolean(readConnectionOverride('PUBLIC_AUTH0_CONNECTION_GOOGLE')),
  },
  {
    id: 'github',
    label: 'GitHub',
    connection: readConnectionOverride('PUBLIC_AUTH0_CONNECTION_GITHUB'),
    enabled: Boolean(readConnectionOverride('PUBLIC_AUTH0_CONNECTION_GITHUB')),
  },
  {
    id: 'microsoft',
    label: 'Microsoft',
    connection: readConnectionOverride('PUBLIC_AUTH0_CONNECTION_MICROSOFT'),
    enabled: Boolean(readConnectionOverride('PUBLIC_AUTH0_CONNECTION_MICROSOFT')),
  },
  {
    id: 'apple',
    label: 'Apple',
    connection: readConnectionOverride('PUBLIC_AUTH0_CONNECTION_APPLE'),
    enabled: Boolean(readConnectionOverride('PUBLIC_AUTH0_CONNECTION_APPLE')),
  },
  {
    id: 'facebook',
    label: 'Facebook',
    connection: readConnectionOverride('PUBLIC_AUTH0_CONNECTION_FACEBOOK'),
    enabled: Boolean(readConnectionOverride('PUBLIC_AUTH0_CONNECTION_FACEBOOK')),
  },
];
