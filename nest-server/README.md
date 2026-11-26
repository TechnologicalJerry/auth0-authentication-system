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
| Pino | ^10.4 | Structured logging with redaction |
| Zod | ^4.6 | Schema & environment validation |
| Vitest | ^4.1 | Fast unit and integration test runner |

## Prerequisites

- **Node.js** ≥ 26.0.0
- **npm** ≥ 12.x
- **PostgreSQL** 18 running and accessible

## Directory Structure

```text
nest-server/
│
├── prisma/
│   ├── schema.prisma           # Prisma models (PostgreSQL 18)
│   └── migrations/             # Database migrations
│
├── src/
│   ├── config/
│   │   ├── env.config.ts       # Zod-validated environment configuration
│   │   ├── database.config.ts  # Database connection pool configuration
│   │   ├── logger.config.ts    # Pino configuration with redaction
│   │   └── app.config.ts       # Centralized application configuration
│   │
│   ├── common/
│   │   ├── constants/          # HTTP status constants
│   │   ├── enums/              # Error codes and shared enumerations
│   │   ├── filters/            # AllExceptionsFilter
│   │   ├── interceptors/       # Logging & Transform interceptors
│   │   ├── interfaces/         # API response type definitions
│   │   ├── middleware/         # RequestIdMiddleware (X-Request-ID)
│   │   ├── types/              # Common domain types
│   │   └── utils/              # AppError class and response formatting helpers
│   │
│   ├── database/
│   │   ├── prisma.client.ts    # Singleton Prisma client with PostgreSQL adapter pool
│   │   ├── database.service.ts # Injectable lifecycle and health checks service
│   │   └── database.module.ts  # Global database module
│   │
│   ├── modules/
│   │   └── health/
│   │       ├── health.types.ts
│   │       ├── health.service.ts
│   │       ├── health.controller.ts
│   │       └── health.module.ts
│   │
│   ├── services/
│   │   └── logger.service.ts   # Singleton Pino logger
│   │
│   ├── app.controller.ts       # Root information controller
│   ├── app.service.ts          # Root service
│   ├── app.module.ts           # Root application module
│   └── main.ts                 # Bootstrap and global hooks
│
└── docs/
    └── architecture.md         # Full architecture specification
```

## Available Scripts

| Command | Description |
|---|---|
| `npm run start:dev` | Start NestJS development server in watch mode |
| `npm run build` | Build TypeScript production bundle |
| `npm run start:prod` | Run compiled production server |
| `npm run test` | Run tests with Vitest |
| `npm run typecheck` | Run type checking without emit |
| `npm run prisma:generate` | Generate Prisma client code |
| `npm run prisma:migrate` | Run database migrations in dev |

## Health Check Endpoints

| Endpoint | Method | Purpose |
|---|---|---|
| `/health` | `GET` | Basic application health and metadata |
| `/health/live` | `GET` | Process liveness probe and memory metrics |
| `/health/ready` | `GET` | Readiness probe verifying PostgreSQL connectivity |
| `/api/v1/health` | `GET` | Versioned basic health check |
| `/api/v1/health/live` | `GET` | Versioned process liveness probe |
| `/api/v1/health/ready`| `GET` | Versioned readiness probe |

## Implementation Status

### ✅ Phase 1 — Foundation & Architecture (Completed)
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

### 🔲 Phase 2 — Auth0 Integration & Authentication Architecture (Planned)
### 🔲 Phase 3 — Authorization, RBAC & User Management (Planned)
### 🔲 Phase 4 — Production-Ready Capabilities & Infrastructure (Planned)
### 🔲 Phase 5 — Final Integration & Test Implementation (Planned)

---

**Current Progress: 1/5 phases completed | 4/5 remaining**
