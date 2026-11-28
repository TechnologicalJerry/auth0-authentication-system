# Deployment & Containerization Guide — NestJS Server

## 1. Multi-Stage Dockerfile

The `Dockerfile` employs multi-stage caching and builds:

1. **Builder Stage**:
   - Base image: `node:26-alpine`
   - Installs build tools and full `devDependencies` via `npm ci`
   - Generates Prisma client code (`npx prisma generate`)
   - Compiles TypeScript to JavaScript (`npm run build`)
   - Prunes devDependencies (`npm prune --omit=dev`)

2. **Runner Stage**:
   - Base image: `node:26-alpine`
   - Runs under non-root system user `node`
   - Copies pruned `node_modules`, compiled `dist`, and Prisma artifacts
   - Executes container healthcheck (`/api/v1/health/live`)
   - Starts application via `node dist/main.js`

---

## 2. Docker Compose Deployment

Spin up the complete container ecosystem:

```bash
docker compose up -d
```

This launches:
- `auth0-nest-postgres` (PostgreSQL 18 on port 5432)
- `auth0-nest-redis` (Redis 8 on port 6379)
- `auth0-nest-server` (NestJS on port 3000)
