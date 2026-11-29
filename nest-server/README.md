# Auth0 Authentication System — NestJS Server

A production-ready, scalable NestJS backend for the Auth0 Authentication System platform running on Node.js 26 Active LTS.

## Technology Stack

| Technology | Version | Purpose |
|---|---|---|
| Node.js | 26.x LTS | Runtime environment |
| TypeScript | ^6.0 | Type-safe development |
| NestJS | ^12.0 | Progressive Node.js framework with dependency injection |
| PostgreSQL | 18 | Relational database |
| Prisma | ^7.10 | Type-safe ORM & migrations with `@prisma/adapter-pg` |
| Redis | 8 | High-throughput authorization caching & distributed rate limiting |
| jose | ^6.2 | Asymmetric JWT & JWKS cryptographic verification |
| ioredis | ^6.0 | High-performance Redis client with exponential reconnect |
| Helmet | ^8.3 | Security headers middleware |
| Swagger UI Express | ^5.0 | Interactive OpenAPI 3.0 documentation |
| Pino | ^10.4 | Structured logging with credential redaction |
| Zod | ^4.6 | Schema & environment validation |
| Vitest | ^4.1 | Fast unit and integration test runner |

## Prerequisites

- **Node.js** ≥ 26.0.0
- **npm** ≥ 12.x
- **PostgreSQL** 18 running and accessible
- **Redis** 8 running and accessible
- **Auth0 account** with a configured tenant and API

## Directory Structure

```text
nest-server/
│
├── Dockerfile                  # Multi-stage production container build
├── .dockerignore               # Container build exclusions
├── docker-compose.yml          # Local multi-service orchestration (Postgres, Redis, NestJS)
│
├── prisma/
│   ├── schema.prisma           # Prisma models (PostgreSQL 18, AuditLog model)
│   ├── seed.ts                 # Idempotent database seed for 5 roles & 13 permissions
│   └── migrations/             # Database migrations
│
├── src/
│   ├── config/
│   │   ├── env.config.ts       # Zod-validated environment configuration (Redis, Rate Limits, Cache)
│   │   ├── database.config.ts  # Database connection pool configuration
│   │   ├── logger.config.ts    # Pino configuration with redaction
│   │   ├── auth0.config.ts     # Auth0 domain, audience & algorithm configuration
│   │   └── app.config.ts       # Centralized application configuration
│   │
│   ├── common/
│   │   ├── constants/          # HTTP status, roles, permissions constants
│   │   ├── decorators/         # @Public(), @CurrentUser(), @CurrentAppUser(), @Roles(), @RequirePermissions(), @RateLimit()
│   │   ├── enums/              # Error codes and shared enumerations
│   │   ├── filters/            # AllExceptionsFilter
│   │   ├── guards/             # AuthGuard, RolesGuard, PermissionsGuard, RateLimitGuard
│   │   ├── interceptors/       # Logging & Transform interceptors
│   │   ├── interfaces/         # API response type definitions
│   │   ├── middleware/         # RequestIdMiddleware, RateLimitMiddleware (global, auth, admin)
│   │   ├── types/              # Common domain types
│   │   └── utils/              # AppError class and response formatting helpers
│   │
│   ├── database/
│   │   ├── prisma.client.ts    # Singleton Prisma client with PostgreSQL adapter pool
│   │   ├── database.service.ts # Injectable lifecycle and health checks service
│   │   └── database.module.ts  # Global database module
│   │
│   ├── infrastructure/
│   │   ├── redis/
│   │   │   ├── redis.constants.ts    # Redis prefixes & reconnect configuration
│   │   │   ├── redis.types.ts        # Redis & rate limit result interfaces
│   │   │   ├── redis.client.ts       # Singleton ioredis client factory
│   │   │   ├── redis.service.ts      # Injectable Redis lifecycle & atomic pipeline service
│   │   │   └── redis.module.ts       # Global Redis module
│   │   └── cache/
│   │       ├── auth-cache.service.ts # Sliding TTL authorization cache & eviction
│   │       └── cache.module.ts       # Global Cache module
│   │
│   ├── integrations/
│   │   └── auth0/
│   │       ├── auth0.constants.ts    # Header names and JWKS timing constants
│   │       ├── auth0.types.ts        # AuthenticatedUser and verification result types
│   │       ├── auth0.client.ts       # jose createRemoteJWKSet with auto-rotation
│   │       ├── auth0.claim-mapper.ts # JWT payload to AuthenticatedUser mapping
│   │       ├── auth0.verifier.ts     # Cryptographic token verification logic
│   │       ├── auth0.service.ts      # Injectable Auth0 verification service
│   │       └── auth0.module.ts       # Global Auth0 module
│   │
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.types.ts         # Response types (AuthStatusResponse, AuthMeResponse)
│   │   │   ├── auth.service.ts       # Status and caller identity service
│   │   │   ├── auth.controller.ts    # Endpoints (/api/v1/auth/status, /api/v1/auth/me)
│   │   │   └── auth.module.ts        # Auth feature module
│   │   │
│   │   ├── health/
│   │   │   ├── health.types.ts       # Liveness, Readiness, Dependencies types
│   │   │   ├── health.service.ts     # Health checks including Redis & Postgres pings
│   │   │   ├── health.controller.ts  # Probes (/health, /live, /ready, /health/dependencies)
│   │   │   └── health.module.ts      # Health feature module
│   │   │
│   │   ├── users/
│   │   │   ├── users.types.ts        # User domain and DTO interfaces
│   │   │   ├── users.schema.ts       # Zod validation schemas
│   │   │   ├── users.repository.ts   # Prisma data access layer
│   │   │   ├── users.service.ts      # JIT provisioning, cache-backed context & audit logging
│   │   │   ├── users.controller.ts   # /api/v1/users endpoints
│   │   │   └── users.module.ts       # Global Users module
│   │   │
│   │   ├── roles/
│   │   │   ├── roles.types.ts        # Role interfaces and DTOs
│   │   │   ├── roles.schema.ts       # Role validation schemas
│   │   │   ├── roles.repository.ts   # Role data access layer
│   │   │   ├── roles.service.ts      # Role management, audit logs & cache eviction
│   │   │   ├── roles.controller.ts   # /api/v1/roles endpoints
│   │   │   └── roles.module.ts       # Global Roles module
│   │   │
│   │   ├── permissions/
│   │   │   ├── permissions.types.ts      # Permission interfaces
│   │   │   ├── permissions.schema.ts     # Permission validation schemas
│   │   │   ├── permissions.repository.ts # Permission data access layer
│   │   │   ├── permissions.service.ts    # Permission assignment & cache invalidation
│   │   │   ├── permissions.controller.ts # /api/v1/permissions endpoints
│   │   │   └── permissions.module.ts     # Global Permissions module
│   │   │
│   │   ├── admin/
│   │   │   ├── admin.types.ts        # Dashboard & statistics DTOs
│   │   │   ├── admin.service.ts      # System metrics & analytics service
│   │   │   ├── admin.controller.ts   # /api/v1/admin endpoints
│   │   │   └── admin.module.ts       # Admin feature module
│   │   │
│   │   └── audit-logs/
│   │       ├── audit-logs.types.ts       # Audit log records and query filters
│   │       ├── audit-logs.schema.ts      # Query validation schemas
│   │       ├── audit-logs.repository.ts  # Multi-criteria filtering & pagination
│   │       ├── audit-logs.service.ts     # Fault-isolated audit logging
│   │       ├── audit-logs.controller.ts  # /api/v1/audit-logs endpoints
│   │       └── audit-logs.module.ts      # Global AuditLogs module
│   │
│   ├── docs/
│   │   └── openapi.spec.ts     # OpenAPI 3.0.3 specification
│   │
│   ├── services/
│   │   └── logger.service.ts   # Singleton Pino logger
│   │
│   ├── app.controller.ts       # Root information controller
│   ├── app.service.ts          # Root service
│   ├── app.module.ts           # Root application module
│   └── main.ts                 # Bootstrap, Helmet, Swagger, CORS, and shutdown hooks
│
├── test/
│   ├── helpers/                      # Mock Auth0 identities, InMemoryRedisMock, NestJS test-app factory
│   ├── unit/                         # Unit tests (config, Auth0, cache, guards, services)
│   ├── integration/                  # Integration tests (health, auth, users, roles, permissions, admin, audit-logs)
│   ├── security/                     # Security tests (auth bypass, RBAC escalation, rate-limit 429)
│   └── app.e2e-spec.ts               # Root application E2E verification
│
└── docs/
    ├── architecture.md               # Full architecture specification
    ├── auth0-integration.md          # Auth0 integration and token verification guide
    ├── rbac.md                       # Role-Based Access Control specification
    ├── authorization-architecture.md # JIT provisioning & guard pipeline
    ├── infrastructure.md             # Infrastructure topology & service diagrams
    ├── security.md                   # Threat model & security controls
    ├── observability.md              # Logging, health probes, and metrics
    ├── deployment.md                 # Containerization & Docker Compose
    └── api-documentation.md          # OpenAPI 3.0.3 & Swagger UI guide
```

## Available Scripts

| Command | Description |
|---|---|
| `npm run start:dev` | Start NestJS development server in watch mode |
| `npm run build` | Build TypeScript production bundle |
| `npm run start:prod` | Run compiled production server |
| `npm run test` | Run unit, integration, and security tests with Vitest |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run test:cov` | Run Vitest with V8 coverage reporting |
| `npm run test:e2e` | Run E2E tests via `vitest.config.e2e.ts` |
| `npm run typecheck` | Run type checking without emit |
| `npm run lint` | Lint codebase with oxlint (`src/` and `test/`) |
| `npm run prisma:generate` | Generate Prisma client code |
| `npm run prisma:migrate` | Run database migrations in dev |
| `npm run prisma:db:seed` | Run idempotent Prisma seed (`prisma/seed.ts`) |
| `npm run db:setup` | Generate Prisma client and execute migrations |

## Implementation Status

### ✅ Phase 1 — Foundation & Architecture
- NestJS 12 application foundation with `@nestjs/platform-express`
- TypeScript strict configuration (ESM `NodeNext`)
- Zod-validated environment configuration (`src/config/env.config.ts`)
- Pino structured logging with credential redaction (`src/services/logger.service.ts`)
- Prisma 7 with PostgreSQL 18 driver adapter (`@prisma/adapter-pg`)
- Global `DatabaseModule` with lifecycle management (`OnModuleInit`, `OnModuleDestroy`)
- Centralized exception filter (`AllExceptionsFilter`) handling `AppError`, `HttpException`, `ZodError`
- Global `TransformInterceptor` ensuring standard `{ success: true, message, data, timestamp }` envelope
- Global `LoggingInterceptor` logging method, duration, status, and correlation ID
- Request correlation ID middleware (`X-Request-ID`)
- Health check module (`/health`, `/health/live`, `/health/ready`, `/live`, `/ready`)
- Graceful shutdown hooks enabled (`app.enableShutdownHooks()`)

### ✅ Phase 2 — Auth0 Integration & Authentication Architecture
- Auth0 JWT access token verification via `jose` v6
- Asymmetric signature validation using Auth0 remote JWKS
- Dynamic key caching, key rotation, and cooldown management
- NestJS `AuthGuard` extracting Bearer tokens and validating caller identity
- Parameter decorator `@CurrentUser()` and route decorator `@Public()`
- Context decoration with `req.auth = user`
- Claim extraction: scopes, Auth0 RBAC permissions, and namespaced custom roles
- Auth module with `/api/v1/auth/me` and `/api/v1/auth/status` endpoints
- Authentication error handling mapping token expiry, audience/issuer mismatches, and format errors
- Complete Auth0 integration guide and client contract (`docs/auth0-integration.md`)

### ✅ Phase 3 — Authorization, RBAC & User Management
- Complete Role-Based Access Control (RBAC) model with 5 system roles (`SUPER_ADMIN`, `ADMIN`, `MANAGER`, `USER`, `VIEWER`)
- 13 fine-grained resource-action permissions catalog (`users:*`, `roles:*`, `permissions:*`, `dashboard:read`, `audit-logs:read`)
- Just-in-Time (JIT) provisioning in `AuthGuard` with auto-sync to PostgreSQL and default `USER` role provisioning
- Account status gating (`isActive`, `isBlocked`) with immediate `403 Forbidden` termination
- Parameter decorator `@CurrentAppUser()` resolving fully populated `CurrentUserContext`
- Decorators `@Roles(...)` and `@RequirePermissions(...)` with `RolesGuard` and `PermissionsGuard`
- Comprehensive User Management module (`GET /users/me`, `PATCH /users/me`, `GET /users`, `GET /users/:id`, `PATCH /users/:id`, `PATCH /users/:id/status`)
- User-Role assignment and revocation endpoints (`POST /users/:id/roles`, `DELETE /users/:id/roles/:roleId`)
- Full Role Management module with immutable system role safeguards and last `SUPER_ADMIN` protection
- Permission inspection and assignment endpoints (`GET /permissions`, `GET /roles/:id/permissions`, `PUT /roles/:id/permissions`)
- Administrative telemetry & analytics module (`GET /admin/dashboard`, `GET /admin/users/statistics`, `GET /admin/roles/statistics`)
- Detailed RBAC and Authorization architecture specifications (`docs/rbac.md`, `docs/authorization-architecture.md`)

### ✅ Phase 4 — Production-Ready Capabilities & Infrastructure
- Redis 8 caching engine with `ioredis` and exponential reconnection backoff
- `AuthCacheService` with sliding TTL caching (300s) for user authorization contexts
- Automated cache invalidation hooks on role mutations, user status changes, and permission edits
- Distributed rate limiting middleware and `RateLimitGuard` utilizing atomic Redis pipelines (`INCR` + `PTTL`)
- 3 rate limiting tiers: Global (100 req/min), Auth (20 req/min), Admin (60 req/min) with IETF headers
- Append-only audit logging system (`AuditLog` model in Prisma with 7 database indexes)
- `AuditLogsModule` with multi-criteria filtering, pagination, and `GET /api/v1/audit-logs` endpoints
- OpenAPI 3.0.3 specification (`openapi.spec.ts`) and interactive Swagger UI at `/docs` and `/api/v1/docs`
- Enhanced health probes (`GET /health/dependencies`) inspecting PostgreSQL and Redis pings and latencies
- HTTP security hardening via `helmet` and origin-whitelisted `cors`
- Multi-stage production `Dockerfile` (Node 26 Alpine, non-root user `node`, pruned dependencies)
- `docker-compose.yml` orchestrating PostgreSQL 18, Redis 8, and NestJS Server
- 5 comprehensive infrastructure specifications: `infrastructure.md`, `security.md`, `observability.md`, `deployment.md`, `api-documentation.md`

### ✅ Phase 5 — Final Integration & Test Implementation (Current)
- Idempotent Prisma seed script (`prisma/seed.ts`) populating 13 system permissions, 5 hierarchical roles, and role-permission mappings
- Updated `prisma.config.ts` and `package.json` with Prisma 7 seed support and database setup scripts
- Configured Vitest 4 (`vitest.config.ts`) with V8 coverage reporting and NestJS `@nestjs/testing` + `supertest` harness
- Created deterministic test helpers (`test/helpers/mock-auth0.ts`, `mock-redis.ts`, `test-app.ts`)
- Authored 12 unit test suites covering config, Auth0 claims & verifier, AuthCacheService, all 4 guards (`AuthGuard`, `RolesGuard`, `PermissionsGuard`, `RateLimitGuard`), and core services
- Authored 7 Supertest integration test suites covering Health, Auth, Users, Roles, Permissions, Admin Analytics, and Audit Logs endpoints
- Authored 3 security test suites validating authentication bypass defense, RBAC privilege escalation protection, and distributed rate limiting enforcement
- Fixed `RateLimitMiddleware` 429 error response envelope to align with `AllExceptionsFilter`

---

**Current Progress: 5/5 phases completed (100% COMPLETE)**
