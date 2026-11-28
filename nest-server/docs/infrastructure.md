# Infrastructure Architecture & Service Topology — NestJS Server

## Overview

The `nest-server` backend leverages enterprise-grade, containerized infrastructure designed for high throughput, sub-millisecond cache hits, resilient distributed rate limiting, and automated operational observability.

```text
                  +---------------------------+
                  |  Client Apps (Web/Mobile) |
                  +-------------+-------------+
                                |  (HTTP/HTTPS)
                                v
                  +---------------------------+
                  |      NestJS Server API    |
                  | (@nestjs/platform-express)|
                  +-------------+-------------+
                                |
             +------------------+------------------+
             |                                     |
             v                                     v
+------------------------+             +------------------------+
|  PostgreSQL 18 DB      |             |  Redis 8 Cache Cluster |
|  - Users & Roles       |             |  - Rate Limit Counters |
|  - Role Permissions    |             |  - User Auth Context   |
|  - Append-Only Audit   |             |  - 300s Sliding TTL    |
+------------------------+             +------------------------+
```

## Core Infrastructure Components

### 1. PostgreSQL 18
- **Primary Data Store**: Persists users, roles, permissions, role assignments, and append-only audit trail.
- **Connection Management**: Managed by `pg.Pool` (`DATABASE_POOL_MIN: 2`, `DATABASE_POOL_MAX: 20`) via `@prisma/adapter-pg`.
- **Integrity**: Enforced foreign key cascades, unique compound indexes, and automated timestamp tracking.

### 2. Redis 8
- **Cache & Throttling Engine**: Powers high-frequency token authorization validation and distributed rate limit counters.
- **Driver**: `ioredis` with exponential backoff reconnect strategy (`factor: 2`, `maxDelay: 2000ms`).
- **Resilience**: Operates in fail-open mode for rate limits and cache fallback to PostgreSQL.

### 3. Auth0 Identity Provider
- **Identity Trust Anchor**: Signs RS256 JWT access tokens.
- **JWKS Resolution**: Caches public keys with 10-minute TTL and 30-second cooldown via `jose`'s `createRemoteJWKSet`.
