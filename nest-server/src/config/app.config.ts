import { envConfig } from './env.config.js';
import { databaseConfig } from './database.config.js';
import { loggerConfig } from './logger.config.js';
import { createAuth0Config } from './auth0.config.js';

export const appConfig = {
  env: envConfig,
  database: databaseConfig,
  logger: loggerConfig,
  auth0: createAuth0Config(envConfig),
  server: {
    port: envConfig.PORT,
    host: envConfig.HOST,
    apiPrefix: envConfig.API_PREFIX,
    appName: envConfig.APP_NAME,
    appVersion: envConfig.APP_VERSION,
    isProduction: envConfig.NODE_ENV === 'production',
    isDevelopment: envConfig.NODE_ENV === 'development',
    isTest: envConfig.NODE_ENV === 'test',
  },
  security: {
    allowedOrigins: envConfig.ALLOWED_ORIGINS,
    trustProxy: envConfig.TRUST_PROXY,
  },
  redis: {
    url: envConfig.REDIS_URL,
    host: envConfig.REDIS_HOST,
    port: envConfig.REDIS_PORT,
    username: envConfig.REDIS_USERNAME,
    password: envConfig.REDIS_PASSWORD,
    tlsEnabled: envConfig.REDIS_TLS_ENABLED,
    connectTimeout: envConfig.REDIS_CONNECT_TIMEOUT,
    maxRetries: envConfig.REDIS_MAX_RETRIES,
    keyPrefix: envConfig.REDIS_KEY_PREFIX,
  },
  rateLimit: {
    windowMs: envConfig.RATE_LIMIT_WINDOW_MS,
    maxRequests: envConfig.RATE_LIMIT_MAX_REQUESTS,
    authMaxRequests: envConfig.RATE_LIMIT_AUTH_MAX_REQUESTS,
    adminMaxRequests: envConfig.RATE_LIMIT_ADMIN_MAX_REQUESTS,
  },
  cache: {
    authTtlSeconds: envConfig.AUTH_CACHE_TTL_SECONDS,
  },
  swagger: {
    enabled: envConfig.SWAGGER_ENABLED,
  },
  shutdown: {
    timeoutMs: envConfig.SHUTDOWN_TIMEOUT_MS,
  },
} as const;

export type AppConfig = typeof appConfig;
