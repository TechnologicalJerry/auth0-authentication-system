# Auth0 Authentication System — Hono Server

A production-ready, ultra-fast Hono backend for the Auth0 Authentication System platform running on Node.js 26 Active LTS.

## Technology Stack

| Technology | Version | Purpose |
|---|---|---|
| Node.js | 26.x LTS | Runtime environment |
| TypeScript | ^7.0 | Type-safe development |
| Hono | ^4.7 | Lightweight, ultrafast Web Standards HTTP framework |
| @hono/node-server | ^1.13 | High-performance Node.js adapter for Hono |
| PostgreSQL | 18 | Relational database |
| Prisma | ^7.10 | Type-safe ORM & migrations with `@prisma/adapter-pg` |
| jose | ^6.2 | Asymmetric JWT & JWKS cryptographic verification |
| Pino | ^10.4 | Structured logging with redaction |
| Zod | ^4.6 | Schema & environment validation |
| ESLint | ^9.21 | Flat configuration static code analysis |
| Prettier | ^3.5 | Code formatting |

## Prerequisites

- **Node.js** ≥ 26.0.0
- **npm** ≥ 12.x
- **PostgreSQL** 18 running and accessible
- **Auth0 account** with a configured tenant and API

## Directory Structure

```text
hono-server/
│
├── prisma/
│   ├── schema.prisma           # Prisma models (ApplicationUser, Role, Permission, UserRole, RolePermission)
│   └── migrations/             # Database migrations
│
├── src/
│   ├── config/
│   │   ├── env.config.ts       # Zod-validated environment configuration
│   │   ├── database.config.ts  # Database connection pool configuration
│   │   ├── logger.config.ts    # Pino configuration with redaction
│   │   ├── auth0.config.ts     # Auth0 domain, audience & algorithm configuration
│   │   └── app.config.ts       # Centralized application configuration
│   │
│   ├── common/
│   │   ├── constants/          # HTTP status, SYSTEM_ROLES, PERMISSIONS constants
│   │   ├── enums/              # Error codes and shared enumerations
│   │   ├── interfaces/         # API response type definitions
│   │   ├── types/              # Common domain types
│   │   └── utils/              # AppError class and response formatting helpers
│   │
│   ├── database/
│   │   ├── prisma.client.ts    # Singleton Prisma client with PostgreSQL adapter pool
│   │   └── database.service.ts # Connection lifecycle and health checks
│   │
│   ├── integrations/
│   │   └── auth0/
│   │       ├── auth0.constants.ts    # Header names and JWKS timing constants
│   │       ├── auth0.types.ts        # AuthenticatedUser and verification result types
│   │       ├── auth0.client.ts       # jose createRemoteJWKSet with auto-rotation
│   │       ├── auth0.claim-mapper.ts # Claim extraction (scopes, permissions, roles)
│   │       ├── auth0.verifier.ts     # Asymmetric JWT verification and error mapping
│   │       └── auth0.module.ts       # Barrel exports
│   │
│   ├── middlewares/
│   │   ├── request-id.middleware.ts          # X-Request-ID propagation
│   │   ├── error-handler.middleware.ts       # Centralized exception and 404 handler
│   │   ├── auth.middleware.ts                # authenticate & optionalAuthenticate middleware
│   │   ├── authorize-role.middleware.ts      # Role-based access control middleware
│   │   └── authorize-permission.middleware.ts# Permission-based access control middleware
│   │
│   ├── modules/
│   │   ├── health/
│   │   │   ├── health.types.ts
│   │   │   ├── health.service.ts
│   │   │   ├── health.controller.ts
│   │   │   └── health.routes.ts
│   │   │
│   │   ├── auth/
│   │   │   ├── auth.types.ts         # /me and /status DTOs
│   │   │   ├── auth.service.ts       # Auth business logic
│   │   │   ├── auth.controller.ts    # Route handlers
│   │   │   └── auth.routes.ts        # Auth routes (/me, /status)
│   │   │
│   │   ├── users/
│   │   │   ├── users.types.ts        # User DTOs and CurrentUserContext
│   │   │   ├── users.schema.ts       # Zod validation schemas
│   │   │   ├── users.repository.ts   # Prisma database access
│   │   │   ├── users.service.ts      # JIT synchronization & user management
│   │   │   ├── users.controller.ts   # User controller handlers
│   │   │   └── users.routes.ts       # User routes (/users/me, /users, etc.)
│   │   │
│   │   ├── roles/
│   │   │   ├── roles.types.ts        # Role DTOs
│   │   │   ├── roles.schema.ts       # Zod validation schemas
│   │   │   ├── roles.repository.ts   # Prisma database access
│   │   │   ├── roles.service.ts      # Role CRUD & user-role assignment
│   │   │   ├── roles.controller.ts   # Role controller handlers
│   │   │   └── roles.routes.ts       # Role routes (/roles, /users/:id/roles)
│   │   │
│   │   ├── permissions/
│   │   │   ├── permissions.types.ts      # Permission DTOs
│   │   │   ├── permissions.schema.ts     # Zod validation schemas
│   │   │   ├── permissions.repository.ts # Prisma database access
│   │   │   ├── permissions.service.ts    # Permission catalog & role mapping
│   │   │   ├── permissions.controller.ts # Permission controller handlers
│   │   │   └── permissions.routes.ts     # Permission routes (/permissions)
│   │   │
│   │   └── admin/
│   │       ├── admin.types.ts        # Admin metric DTOs
│   │       ├── admin.service.ts      # Aggregate statistics calculation
│   │       ├── admin.controller.ts   # Admin controller handlers
│   │       └── admin.routes.ts       # Admin routes (/admin/dashboard, etc.)
│   │
│   ├── services/
│   │   └── logger.service.ts   # Singleton Pino logger
│   │
│   ├── app.ts                  # Hono app factory (createApp)
│   └── server.ts               # Server bootstrap, listen & graceful shutdown
│
├── docs/
│   ├── architecture.md               # Architecture and phase roadmap
│   ├── auth0-integration.md          # Auth0 token verification and frontend contract
│   ├── rbac.md                       # Roles and permissions catalog
│   └── authorization-architecture.md # JIT user sync & authorization architecture
│
├── .env.example                # Environment variable template
├── .gitignore                  # Git ignore rules
├── .prettierrc                 # Prettier configuration
├── .prettierignore             # Prettier ignore rules
├── eslint.config.js            # ESLint flat configuration
├── tsconfig.json               # TypeScript configuration
├── tsconfig.build.json         # TypeScript production build configuration
├── package.json                # Project metadata and scripts
└── README.md                   # This file
```

---

## API Overview

| Resource | Method | Endpoint | Protection |
|---|---|---|---|
| **Health** | `GET` | `/health` (also `/api/v1/health`) | Public |
| **Health Liveness** | `GET` | `/health/live` (also `/live`) | Public |
| **Health Readiness**| `GET` | `/health/ready` (also `/ready`) | Public |
| **Auth** | `GET` | `/api/v1/auth/status` | Public |
| **Auth** | `GET` | `/api/v1/auth/me` | Authenticated |
| **Users** | `GET` | `/api/v1/users/me` | Authenticated |
| **Users** | `PATCH` | `/api/v1/users/me` | Authenticated |
| **Users** | `GET` | `/api/v1/users` | Permission: `users:read` |
| **Users** | `GET` | `/api/v1/users/:id` | Permission: `users:read` |
| **Users** | `PATCH` | `/api/v1/users/:id` | Permission: `users:update` |
| **Users** | `PATCH` | `/api/v1/users/:id/status` | Permission: `users:update` |
| **User Roles** | `POST` | `/api/v1/users/:id/roles` | Permission: `roles:assign` |
| **User Roles** | `DELETE` | `/api/v1/users/:id/roles/:roleId` | Permission: `roles:assign` |
| **Roles** | `GET` | `/api/v1/roles` | Permission: `roles:read` |
| **Roles** | `GET` | `/api/v1/roles/:id` | Permission: `roles:read` |
| **Roles** | `POST` | `/api/v1/roles` | Permission: `roles:create` |
| **Roles** | `PATCH` | `/api/v1/roles/:id` | Permission: `roles:update` |
| **Roles** | `DELETE` | `/api/v1/roles/:id` | Permission: `roles:delete` |
| **Role Permissions** | `GET` | `/api/v1/roles/:id/permissions` | Permission: `permissions:read` |
| **Role Permissions** | `PUT` | `/api/v1/roles/:id/permissions` | Permission: `permissions:manage` |
| **Permissions** | `GET` | `/api/v1/permissions` | Permission: `permissions:read` |
| **Admin** | `GET` | `/api/v1/admin/dashboard` | Role: `SUPER_ADMIN`, `ADMIN` |
| **Admin** | `GET` | `/api/v1/admin/users/statistics` | Role: `SUPER_ADMIN`, `ADMIN` |
| **Admin** | `GET` | `/api/v1/admin/roles/statistics` | Role: `SUPER_ADMIN`, `ADMIN` |

---

## Implementation Status

### ✅ Phase 1 — Foundation & Architecture
- Hono 4 application foundation with `@hono/node-server`
- TypeScript strict configuration (ESM `NodeNext`)
- Zod-validated environment configuration
- Pino structured logging with credential redaction
- Prisma 7 with PostgreSQL 18 driver adapter (`@prisma/adapter-pg`)
- Centralized error handling (`app.onError`) and not-found handler (`app.notFound`)
- Request correlation ID middleware (`X-Request-ID`)
- Health check module (`/health`, `/health/live`, `/health/ready`)
- Graceful shutdown for HTTP server and database pool

### ✅ Phase 2 — Auth0 Integration & Authentication Architecture
- Auth0 JWT access token verification via `jose` v6
- Asymmetric signature validation using Auth0 remote JWKS
- Dynamic key caching, key rotation, and cooldown management
- Hono authentication middleware: `authenticate` (mandatory) and `optionalAuthenticate`
- Context decoration with `c.set('auth', user)`
- Claim extraction: scopes, Auth0 RBAC permissions, and namespaced custom roles
- Auth module with `/api/v1/auth/me` and `/api/v1/auth/status` endpoints
- Authentication error handling mapping token expiry, audience/issuer mismatches, and format errors
- Complete Auth0 integration guide and frontend client contract (`docs/auth0-integration.md`)

### ✅ Phase 3 — Authorization, RBAC & User Management
- Prisma models: `ApplicationUser`, `Role`, `Permission`, `UserRole`, `RolePermission`
- Just-in-Time (JIT) user profile synchronization from Auth0 tokens
- Role-Based Access Control (RBAC) with 5 system roles (`SUPER_ADMIN`, `ADMIN`, `MANAGER`, `USER`, `VIEWER`)
- Granular resource-action permissions (`users:read`, `roles:assign`, etc.)
- Reusable Hono authorization middleware (`authorizeRole`, `authorizePermission`)
- Context decoration with `c.set('currentUser', currentUser)`
- User management API (`/users/me`, `/users`, status management)
- Role management API and user-role assignment/revocation with lockout and system role safeguards
- Permission management API and atomic bulk role-permission mapping
- Admin metrics and system dashboard APIs
- Complete RBAC, architecture, and API documentation

### ✅ Phase 4 — Production-Ready Capabilities & Infrastructure
- Redis 8 client infrastructure with reconnection exponential backoff and fail-safe handling (`ioredis`)
- Authorization context caching (`AuthCacheService`) with 300s TTL and automated invalidation triggers
- Distributed atomic rate limiting with standard IETF headers (`RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`, `Retry-After`)
- Tiered limiters: Global (100 req/min), Auth (20 req/min), Admin (60 req/min)
- Append-only structured `AuditLog` Prisma model and fault-isolated logging service
- Audit log management API (`GET /api/v1/audit-logs`, `GET /api/v1/audit-logs/:id`) with filtering and pagination
- Health probes enhancement (`/health`, `/health/live`, `/health/ready`, `/health/dependencies`)
- Interactive OpenAPI 3.0.3 specification and embedded Swagger UI at `/docs` and `/api/v1/docs`
- Security hardening: Hono `secureHeaders` and configurable CORS origin whitelisting
- Graceful shutdown draining HTTP connections, disconnecting Redis, and closing database pool
- Multi-stage production `Dockerfile` and `docker-compose.yml` orchestrating PostgreSQL, Redis, and Hono Server
- Documentation: `docs/infrastructure.md`, `docs/security.md`, `docs/observability.md`, `docs/deployment.md`, `docs/api-documentation.md`

### ✅ Phase 5 — Final Integration, Test Implementation & Production Readiness (Completed)
- Complete unit test suite (Vitest v3) testing environment validation, token claims mapping, JWT verifier, authorization cache, Hono auth middleware, rate limiter middleware, and RBAC middlewares
- Domain service unit tests covering `usersService`, `rolesService`, `permissionsService`, and `auditLogsService`
- Integration test suite testing `/health` probes, `/auth` endpoints, `/users` management, `/roles`, `/permissions`, `/admin`, and `/audit-logs`
- Specialized security test suite verifying authentication bypass defenses, RBAC privilege escalation prevention, and distributed rate limiting throttling
- Mock helpers (`mock-auth0.ts`, `mock-redis.ts`, `test-app.ts`) for deterministic test execution
- Prisma seed script (`prisma/seed.ts`) populating all 13 system permissions and 5 hierarchical system roles
- Configured Vitest test runner with v8 coverage provider and npm test scripts

---

**Current Progress: 5/5 phases completed | 100% COMPLETE**
