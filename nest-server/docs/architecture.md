# NestJS Server Architecture Specification

## 1. Overview

`nest-server` is an enterprise-grade backend for the `auth0-authentication-system` platform built on **NestJS 12**, **Express**, and **Node.js 26 Active LTS**.

It faithfully mirrors the domain model, database schema, security posture, and role-based access control established in `express-server`, `fastify-server`, and `hono-server`, while leveraging NestJS's modular dependency injection architecture, decorators, interceptors, and exception filters.

---

## 2. Technology Stack

- **Runtime**: Node.js 26.x Active LTS
- **Language**: TypeScript 6.x / 7.x (ESM `NodeNext`)
- **HTTP Framework**: NestJS 12 with Express adapter (`@nestjs/platform-express`)
- **Database**: PostgreSQL 18
- **ORM**: Prisma 7.x with `@prisma/adapter-pg` driver adapter
- **Configuration & Validation**: Zod 4.x
- **Logging**: Pino 10.x with sensitive field redaction
- **Testing**: Vitest 4.x with `@vitest/coverage-v8`

---

## 3. Directory Layout

```text
nest-server/
│
├── prisma/
│   ├── schema.prisma           # Prisma models (PostgreSQL 18)
│   └── migrations/             # Database migrations
│
├── src/
│   ├── config/
│   │   ├── env.config.ts       # Environment schema validation with Zod
│   │   ├── database.config.ts  # Database connection pool configuration
│   │   ├── logger.config.ts    # Pino configuration and sensitive field redaction
│   │   └── app.config.ts       # Centralized application configuration
│   │
│   ├── common/
│   │   ├── constants/          # HTTP status constants
│   │   ├── enums/              # Error codes and shared enumerations
│   │   ├── filters/            # Centralized exception filter (AllExceptionsFilter)
│   │   ├── interceptors/       # Logging & Response Transform interceptors
│   │   ├── interfaces/         # Standard API response interfaces
│   │   ├── middleware/         # X-Request-ID propagation middleware
│   │   ├── types/              # Common domain types
│   │   └── utils/              # AppError class and response formatting helpers
│   │
│   ├── database/
│   │   ├── prisma.client.ts    # Singleton PrismaClient with PostgreSQL adapter pool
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
│   ├── app.module.ts           # Root NestJS module
│   └── main.ts                 # Bootstrap, global interceptors, filters & CORS
│
├── docs/
│   └── architecture.md         # This specification
│
├── .env.example
├── prisma.config.ts
├── package.json
└── tsconfig.json
```

---

## 4. Key Architectural Decisions

### 4.1 Environment Validation
Environment variables are parsed and validated via Zod on application initialization (`src/config/env.config.ts`). Missing or invalid configuration variables immediately halt process startup with clear diagnostics.

### 4.2 Database Access with Prisma 7
PostgreSQL 18 is accessed through `@prisma/adapter-pg` using a dedicated client pool with configurable min/max connection thresholds, timeouts, and idle limits. `DatabaseService` implements `OnModuleInit` and `OnModuleDestroy` to ensure clean lifecycle management.

### 4.3 Structured Logging with Pino
High-throughput structured JSON logging using Pino with automatic redaction of sensitive credentials (`authorization`, `cookie`, `password`, `token`, `secret`).

### 4.4 Request Correlation
The `RequestIdMiddleware` ensures every incoming HTTP request carries or receives an `X-Request-ID` UUID header, tracked in logs and error responses.

### 4.5 Standardized Responses & Error Envelope
- **Success responses**: Wrapped in `{ success: true, statusCode, message, data, timestamp }` via `TransformInterceptor`.
- **Error responses**: Unified through `AllExceptionsFilter` producing `{ success: false, statusCode, errorCode, message, errors?, path, requestId, timestamp }`.

### 4.6 Health Probes
- `GET /health` and `GET /api/v1/health`: Basic status probe.
- `GET /health/live` and `GET /live`: Liveness check with memory breakdown.
- `GET /health/ready` and `GET /ready`: Readiness check asserting PostgreSQL connectivity.
