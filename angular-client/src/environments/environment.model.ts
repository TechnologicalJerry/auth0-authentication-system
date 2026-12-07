export interface Auth0EnvironmentConfig {
  readonly domain: string;
  readonly clientId: string;
  readonly audience: string;
  readonly scope: string;
  readonly redirectUri: string;
  readonly logoutUri: string;
  readonly rolesClaimNamespace: string;
  readonly dbConnection?: string;
}

export interface ApiEnvironmentConfig {
  readonly baseUrl: string;
  readonly trustedOrigins: readonly string[];
  readonly timeoutMs: number;
}

export interface AppEnvironment {
  readonly production: boolean;
  readonly name: 'development' | 'staging' | 'production';
  readonly appName: string;
  readonly appShortName: string;
  readonly enableDebugLogs: boolean;
  readonly auth0: Auth0EnvironmentConfig;
  readonly api: ApiEnvironmentConfig;
}
