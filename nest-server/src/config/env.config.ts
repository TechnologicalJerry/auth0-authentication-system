import { config } from 'dotenv';
import { z } from 'zod';

config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  HOST: z.string().default('0.0.0.0'),
  API_PREFIX: z.string().default('/api/v1'),
  APP_NAME: z.string().default('nest-server'),
  APP_VERSION: z.string().default('1.0.0'),

  // Database
  DATABASE_URL: z.string().url('DATABASE_URL must be a valid PostgreSQL connection string').default(
    'postgresql://auth_user:auth_secure_password_2026@localhost:5432/auth0_auth_db?schema=public'
  ),
  DATABASE_POOL_MIN: z.coerce.number().int().nonnegative().default(2),
  DATABASE_POOL_MAX: z.coerce.number().int().positive().default(20),
  DATABASE_CONNECTION_TIMEOUT_MS: z.coerce.number().int().positive().default(5000),
  DATABASE_IDLE_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),

  // Logging
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  LOG_PRETTY: z
    .string()
    .transform((val) => val === 'true')
    .default('false'),

  // Security
  ALLOWED_ORIGINS: z
    .string()
    .default('http://localhost:3000,http://localhost:4200,http://localhost:5173')
    .transform((val) => val.split(',').map((origin) => origin.trim())),
  TRUST_PROXY: z
    .string()
    .transform((val) => val === 'true')
    .default('false'),

  // Auth0 Identity Provider Configuration
  AUTH0_DOMAIN: z.string().default('dev-example.us.auth0.com'),
  AUTH0_AUDIENCE: z.string().default('https://api.auth0-auth-system.local'),
  AUTH0_ISSUER_BASE_URL: z.string().url().optional(),
  AUTH0_CLIENT_ID: z.string().optional(),
  AUTH0_CLIENT_SECRET: z.string().optional(),
  AUTH0_ALGORITHMS: z.string().default('RS256'),
  AUTH0_JWKS_URI: z.string().url().optional(),
  AUTH0_CLOCK_TOLERANCE: z.coerce.number().int().nonnegative().default(5),
  AUTH0_TOKEN_MAX_AGE: z.coerce.number().int().positive().optional(),
  AUTH0_ROLES_CLAIM_NAMESPACE: z.string().default('https://api.auth0-auth-system.local/roles'),

  // Redis 8 Configuration
  REDIS_URL: z.string().optional(),
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_USERNAME: z.string().optional(),
  REDIS_PASSWORD: z.string().optional(),
  REDIS_TLS_ENABLED: z
    .string()
    .transform((val) => val === 'true')
    .default('false'),
  REDIS_CONNECT_TIMEOUT: z.coerce.number().int().positive().default(10000),
  REDIS_MAX_RETRIES: z.coerce.number().int().nonnegative().default(5),
  REDIS_KEY_PREFIX: z.string().default('auth0_nest:'),

  // Distributed Rate Limiting
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(100),
  RATE_LIMIT_AUTH_MAX_REQUESTS: z.coerce.number().int().positive().default(20),
  RATE_LIMIT_ADMIN_MAX_REQUESTS: z.coerce.number().int().positive().default(60),

  // Authorization Caching
  AUTH_CACHE_TTL_SECONDS: z.coerce.number().int().positive().default(300),

  // Swagger Documentation
  SWAGGER_ENABLED: z
    .string()
    .transform((val) => val === 'true')
    .default('true'),

  // Graceful Shutdown
  SHUTDOWN_TIMEOUT_MS: z.coerce.number().int().positive().default(10000),
});

export type EnvConfig = z.infer<typeof envSchema>;

function validateEnv(): EnvConfig {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const errorDetails = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    console.error(`\n❌ Invalid environment configuration:\n${errorDetails}\n`);
    throw new Error('Environment validation failed');
  }

  return result.data;
}

export const envConfig = validateEnv();
